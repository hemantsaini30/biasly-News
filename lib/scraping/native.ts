/** Fetches a page directly, and tells a block apart from other failures. */
import "server-only";
import { ScrapeError } from "@/lib/scraping/errors";
import { getWithRetry, type HttpResult } from "@/lib/scraping/retry";

const TIMEOUT_MS = 30_000;
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};
const BLOCKING_STATUSES = new Set([401, 403, 429, 503]);
const CHALLENGE_TITLE =
  /<title[^>]*>\s*(just a moment(\.{3}|…)?|access denied)\s*<\/title>/i;
/** A real page can load a captcha script too, so only a short one counts. */
const SHORT_PAGE_LENGTH = 15_000;

export type NativeResult =
  | { ok: true; html: string }
  | { ok: false; blocked: string };

export function isChallengePage(html: string) {
  return (
    CHALLENGE_TITLE.test(html) ||
    (html.length < SHORT_PAGE_LENGTH && html.includes("captcha-delivery.com"))
  );
}

/** The body as text, in the charset the response names. */
export function decodeHtml({ headers, body }: HttpResult) {
  const charset = headers
    .get("content-type")
    ?.match(/charset=["']?([\w-]+)/i)?.[1];

  try {
    return new TextDecoder(charset ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}

/** Throws `ScrapeError` for a failure that is not a block. */
export async function fetchNative(url: string): Promise<NativeResult> {
  let response: HttpResult;
  try {
    response = await getWithRetry(url, {
      headers: HEADERS,
      timeoutMs: TIMEOUT_MS,
    });
  } catch (error) {
    throw new ScrapeError("Could not reach the site", { cause: error });
  }

  const { status, headers } = response;
  if (headers.get("cf-mitigated") === "challenge") {
    return { ok: false, blocked: "bot challenge" };
  }
  if (BLOCKING_STATUSES.has(status)) {
    return { ok: false, blocked: `status ${status}` };
  }
  if (status < 200 || status >= 300) {
    throw new ScrapeError(`Page returned ${status}`);
  }

  const type = headers.get("content-type");
  if (type && !/html/i.test(type)) {
    throw new ScrapeError("Page was not HTML");
  }

  const html = decodeHtml(response);
  if (isChallengePage(html)) return { ok: false, blocked: "bot challenge" };
  if (!html.trim()) throw new ScrapeError("Page was empty");

  return { ok: true, html };
}
