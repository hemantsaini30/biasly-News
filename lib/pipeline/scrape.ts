/** The scrape-to-insert pipeline (`AGENTS.md` 9). */
import "server-only";
import { parseArticle } from "@/lib/parsing/article";
import { extractStoryLinks } from "@/lib/parsing/homepage-links";
import {
  candidateRejection,
  getStrategy,
  type ParserStrategy,
} from "@/lib/parsing/url-rules";
import { validateArticle } from "@/lib/parsing/validate";
import { createLogger, errorMessage } from "@/lib/pipeline/logger";
import type { ScrapeOptions, ScrapeSummary } from "@/lib/pipeline/types";
import { ScrapeError } from "@/lib/scraping/errors";
import { createPageFetcher, type PageFetcher } from "@/lib/scraping/fetch-page";
import { getExistingUrls, insertArticle } from "@/lib/supabase/queries/articles";
import { getActiveSources } from "@/lib/supabase/queries/sources";
import type { SourceRow } from "@/lib/supabase/types";

export const DEFAULT_LIMIT_PER_SOURCE = 5;
export const MAX_LIMIT_PER_SOURCE = 20;
/** Caps detail requests at this many per wanted article. */
const ATTEMPTS_PER_ARTICLE = 3;
const DETAIL_CONCURRENCY = 3;

const { progress: logProgress, record: recordLog } = createLogger("scrape");

export class NoActiveSourcesError extends Error {}
export class UnknownSourceError extends Error {}

type SourceRun = {
  source: SourceRow;
  strategy: ParserStrategy;
  summary: ScrapeSummary;
  fetcher: PageFetcher;
  /** No detail page is started after this. */
  deadline: number;
};

async function selectSources(names?: string[]) {
  const active = await getActiveSources();
  if (active.length === 0) {
    throw new NoActiveSourcesError("There are no active sources");
  }
  if (!names) return active;

  const activeNames = active.map((source) => source.name);
  const known = new Set(activeNames.map((name) => name.toLowerCase()));
  const unknown = names.filter((name) => !known.has(name.toLowerCase()));
  if (unknown.length > 0) {
    throw new UnknownSourceError(
      `Unknown or inactive source: ${unknown.join(", ")}. Active: ${activeNames.join(", ")}`,
    );
  }

  const wanted = new Set(names.map((name) => name.toLowerCase()));
  return active.filter((source) => wanted.has(source.name.toLowerCase()));
}

function countReason(summary: ScrapeSummary, reason: string) {
  summary.rejectionReasons[reason] =
    (summary.rejectionReasons[reason] ?? 0) + 1;
}

/** Scrapes, validates and stores one article. `true` when it was inserted. */
async function processCandidate(
  url: string,
  { source, strategy, summary, fetcher }: SourceRun,
): Promise<boolean> {
  try {
    const html = await fetcher.fetchPageHtml(url);
    summary.detailPagesScraped += 1;

    const result = validateArticle(parseArticle(html, url, strategy), {
      url,
      sourceName: source.name,
      strategy,
    });
    if (!result.ok) {
      summary.articlesRejected += 1;
      countReason(summary, result.reason);
      logProgress(`${source.name}: rejected (${result.reason}) ${url}`);
      return false;
    }

    // The page may name a canonical URL that is stored under another link.
    const stored = await getExistingUrls([result.article.canonical_url]);
    const inserted =
      stored.size > 0
        ? null
        : await insertArticle({
            ...result.article,
            source_id: source.id,
            original_url: url,
          });
    if (inserted?.status !== "inserted") {
      summary.duplicatesSkipped += 1;
      logProgress(`${source.name}: duplicate ${url}`);
      return false;
    }

    summary.articlesInserted += 1;
    logProgress(`${source.name}: inserted "${result.article.title}"`);
    return true;
  } catch (error) {
    summary.articlesFailed += 1;
    await recordLog(
      "warn",
      "scrape.article_failed",
      `${source.name}: failed ${url} (${errorMessage(error)})`,
      { source: source.name, url },
    );
    return false;
  }
}

async function scrapeSource(run: SourceRun, limit: number) {
  const { source, strategy, summary, fetcher, deadline } = run;
  logProgress(`${source.name}: started`);

  const html = await fetcher.fetchPageHtml(source.listing_url);
  logProgress(`${source.name}: homepage fetched`);

  const links = extractStoryLinks(html, source.listing_url);
  summary.candidatesFound += links.length;
  logProgress(`${source.name}: ${links.length} candidate links found`);

  const candidates = links.filter((url) => {
    const reason = candidateRejection(url, source.listing_url, strategy);
    if (!reason) return true;

    summary.candidatesRejected += 1;
    countReason(summary, reason);
    return false;
  });
  logProgress(
    `${source.name}: ${links.length - candidates.length} rejected before detail scrape`,
  );

  const stored = await getExistingUrls(candidates);
  const fresh = candidates.filter((url) => !stored.has(url));
  summary.duplicatesSkipped += candidates.length - fresh.length;
  logProgress(
    `${source.name}: ${candidates.length - fresh.length} duplicates skipped`,
  );

  const queue = fresh.slice(0, limit * ATTEMPTS_PER_ARTICLE);
  const scrapedBefore = summary.detailPagesScraped;
  const rejectedBefore = summary.articlesRejected;
  let inserted = 0;

  for (let next = 0; inserted < limit && next < queue.length; ) {
    if (Date.now() >= deadline) {
      logProgress(`${source.name}: time share spent, stopping here`);
      break;
    }

    // Never more in flight than are still wanted, so the limit holds.
    const batch = queue.slice(
      next,
      next + Math.min(DETAIL_CONCURRENCY, limit - inserted),
    );
    next += batch.length;

    const results = await Promise.all(
      batch.map((url) => processCandidate(url, run)),
    );
    inserted += results.filter(Boolean).length;
  }

  await recordLog(
    "info",
    "scrape.source_completed",
    `${source.name}: ${inserted} inserted, ${summary.articlesRejected - rejectedBefore} rejected, ${summary.detailPagesScraped - scrapedBefore} detail pages scraped`,
    { source: source.name, candidates: links.length, inserted },
  );
}

export async function runScrape({
  sourceNames,
  limitPerSource = DEFAULT_LIMIT_PER_SOURCE,
  timeBudgetMs = Infinity,
}: ScrapeOptions = {}): Promise<ScrapeSummary> {
  const startedAt = Date.now();
  const sources = await selectSources(sourceNames);
  const names = sources.map((source) => source.name);
  const summary: ScrapeSummary = {
    status: "completed",
    sourcesChecked: 0,
    candidatesFound: 0,
    candidatesRejected: 0,
    duplicatesSkipped: 0,
    detailPagesScraped: 0,
    articlesInserted: 0,
    articlesRejected: 0,
    articlesFailed: 0,
    durationMs: 0,
    rejectionReasons: {},
    sourceErrors: [],
    fallback: null,
  };
  const fetcher = createPageFetcher(logProgress);

  await recordLog(
    "info",
    "scrape.started",
    `Scrape started: ${names.join(", ")}, up to ${limitPerSource} per source`,
    { sources: names, limitPerSource },
  );

  const scrapeDeadline = startedAt + timeBudgetMs;

  for (const [index, source] of sources.entries()) {
    const now = Date.now();
    if (now >= scrapeDeadline) {
      logProgress(`${source.name}: skipped, no scraping time left`);
      continue;
    }
    // An equal share of what is left, so later sources are not starved.
    const deadline = now + (scrapeDeadline - now) / (sources.length - index);
    summary.sourcesChecked += 1;
    const strategy = getStrategy(source.parser_strategy);

    try {
      await scrapeSource(
        { source, strategy, summary, fetcher, deadline },
        limitPerSource,
      );
    } catch (error) {
      // Only fetch messages are safe and useful to hand back to the caller.
      summary.sourceErrors.push({
        source: source.name,
        message:
          error instanceof ScrapeError
            ? error.message
            : "Unexpected error. See the server log.",
      });
      await recordLog(
        "error",
        "scrape.source_failed",
        `${source.name}: ${errorMessage(error)}`,
        { source: source.name },
      );
    }
  }

  if (summary.sourceErrors.length === summary.sourcesChecked) {
    summary.status = "failed";
  } else if (summary.sourceErrors.length > 0 || summary.articlesFailed > 0) {
    summary.status = "completed_with_errors";
  }
  summary.fallback = await fetcher.fallbackReport();
  summary.durationMs = Date.now() - startedAt;

  await recordLog(
    summary.status === "failed" ? "error" : "info",
    summary.status === "failed" ? "scrape.failed" : "scrape.completed",
    `Scrape ${summary.status}: ${summary.articlesInserted} inserted, ${summary.articlesRejected} rejected, ${summary.articlesFailed} failed, ${summary.duplicatesSkipped} duplicates, ${summary.fallback.creditsUsed} fallback credits`,
    summary,
  );
  logProgress(`Summary: ${JSON.stringify(summary, null, 2)}`);

  return summary;
}
