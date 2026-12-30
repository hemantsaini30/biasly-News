/**
 * ScrapingAnt, the fallback for blocked pages. Datacenter proxy without a
 * browser: the cheapest request it offers. https://docs.scrapingant.com
 */
import "server-only";
import { z } from "zod";
import { ScrapeError } from "@/lib/scraping/errors";
import { decodeHtml, isChallengePage } from "@/lib/scraping/native";
import {
  getWithRetry,
  isRetryableStatus,
  type HttpResult,
} from "@/lib/scraping/retry";

const API = "https://api.scrapingant.com/v2";
/** How long ScrapingAnt may take, and how long we wait for its answer. */
const PAGE_TIMEOUT_SECONDS = 30;
const TIMEOUT_MS = 45_000;
const USAGE_TIMEOUT_MS = 10_000;

/** A bad key or no credits left. Every later request would fail too. */
export class ScrapingAntRefusedError extends ScrapeError {}

const problemSchema = z.object({ detail: z.string() });
const usageSchema = z.object({
  plan_total_credits: z.number(),
  remained_credits: z.number(),
  end_date: z.string(),
});

export type ScrapingAntUsage = z.infer<typeof usageSchema>;

function apiKey() {
  return process.env.SCRAPINGANT_API_KEY?.trim() || null;
}

export function hasScrapingAntKey() {
  return apiKey() !== null;
}

/** Credits one request costs. Google domains cost more. */
export function scrapingAntCost(url: string) {
  return /(^|\.)google\.[a-z.]+$/i.test(new URL(url).hostname) ? 10 : 1;
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs tasks one at a time: the free plan allows one active request. */
export function inScrapingAntQueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * The HTML of one page. `onCharge` receives the credits spent, which can
 * happen even when the page itself turns out to be unusable.
 */
export async function fetchThroughScrapingAnt(
  url: string,
  onCharge: (credits: number) => void,
): Promise<string> {
  const key = apiKey();
  if (!key) throw new ScrapeError("Missing SCRAPINGANT_API_KEY");

  const query = new URLSearchParams({
    url,
    browser: "false",
    timeout: String(PAGE_TIMEOUT_SECONDS),
  });

  let response: HttpResult;
  try {
    response = await getWithRetry(`${API}/general?${query}`, {
      headers: { "x-api-key": key },
      timeoutMs: TIMEOUT_MS,
      // 409: another request is active. 423: the site detected this one.
      isRetryable: (status) =>
        status === 409 || status === 423 || isRetryableStatus(status),
    });
  } catch (error) {
    throw new ScrapeError("Could not reach ScrapingAnt", { cause: error });
  }

  const { status, headers } = response;
  if (status === 403) {
    throw new ScrapingAntRefusedError(
      "ScrapingAnt refused the request (403): check the API key and remaining credits",
    );
  }
  if (status !== 200) {
    const problem = problemSchema.safeParse(parseJson(decodeHtml(response)));
    const detail = problem.success
      ? `: ${problem.data.detail.slice(0, 200)}`
      : "";
    throw new ScrapeError(`ScrapingAnt returned ${status}${detail}`);
  }

  onCharge(Number(headers.get("ant-credits-cost")) || scrapingAntCost(url));

  const pageStatus = headers.get("ant-page-status-code");
  if (pageStatus && pageStatus !== "200") {
    throw new ScrapeError(`Page returned ${pageStatus} through ScrapingAnt`);
  }

  const html = decodeHtml(response);
  if (isChallengePage(html)) {
    throw new ScrapeError("Still blocked through ScrapingAnt");
  }
  if (!html.trim()) throw new ScrapeError("Page was empty");

  return html;
}

/** This month's credits, or `null` if they cannot be read. */
export async function getScrapingAntUsage(): Promise<ScrapingAntUsage | null> {
  const key = apiKey();
  if (!key) return null;

  try {
    const response = await getWithRetry(`${API}/usage`, {
      headers: { "x-api-key": key },
      timeoutMs: USAGE_TIMEOUT_MS,
    });
    if (response.status !== 200) return null;

    const usage = usageSchema.safeParse(parseJson(decodeHtml(response)));
    return usage.success ? usage.data : null;
  } catch {
    return null;
  }
}
