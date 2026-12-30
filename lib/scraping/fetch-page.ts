/** Native `fetch` first, ScrapingAnt only when the site blocks it. */
import "server-only";
import { ScrapeError } from "@/lib/scraping/errors";
import { fetchNative } from "@/lib/scraping/native";
import {
  fetchThroughScrapingAnt,
  getScrapingAntUsage,
  hasScrapingAntKey,
  inScrapingAntQueue,
  scrapingAntCost,
  ScrapingAntRefusedError,
} from "@/lib/scraping/scrapingant";

/**
 * Most ScrapingAnt credits one run may spend. Even hourly runs would stay under
 * the free 10,000 a month: 744 runs x 13 = 9,672.
 */
export const FALLBACK_CREDIT_CAP = 13;

export type FallbackReport = {
  requests: number;
  succeeded: number;
  creditsUsed: number;
  creditCap: number;
  /** `null` when ScrapingAnt's usage cannot be read, or there is no key. */
  monthlyCreditsTotal: number | null;
  monthlyCreditsRemaining: number | null;
  periodEnd: string | null;
};

/** One per run: the credit cap and the "key refused" state belong to it. */
export function createPageFetcher(log: (message: string) => void) {
  const counts = { requests: 0, succeeded: 0, creditsUsed: 0 };
  let refused: string | null = null;

  function fetchBlockedPage(url: string, blocked: string) {
    // The checks run inside the queue, after earlier requests were charged.
    return inScrapingAntQueue(async () => {
      if (!hasScrapingAntKey()) {
        throw new ScrapeError(
          `Blocked (${blocked}) and SCRAPINGANT_API_KEY is not set`,
        );
      }
      if (refused) throw new ScrapeError(`Blocked (${blocked}). ${refused}`);
      if (counts.creditsUsed + scrapingAntCost(url) > FALLBACK_CREDIT_CAP) {
        throw new ScrapeError(
          `Blocked (${blocked}) and the run's ${FALLBACK_CREDIT_CAP} fallback credits are spent`,
        );
      }

      counts.requests += 1;
      let charged = 0;
      try {
        const html = await fetchThroughScrapingAnt(url, (credits) => {
          charged = credits;
          counts.creditsUsed += credits;
        });
        counts.succeeded += 1;
        return html;
      } catch (error) {
        if (error instanceof ScrapingAntRefusedError) refused = error.message;
        throw error;
      } finally {
        log(`fallback for ${url} (${blocked}): ${charged} credits`);
      }
    });
  }

  return {
    async fetchPageHtml(url: string): Promise<string> {
      const result = await fetchNative(url);
      return result.ok ? result.html : fetchBlockedPage(url, result.blocked);
    },

    async fallbackReport(): Promise<FallbackReport> {
      const usage = await getScrapingAntUsage();

      return {
        ...counts,
        creditCap: FALLBACK_CREDIT_CAP,
        monthlyCreditsTotal: usage?.plan_total_credits ?? null,
        monthlyCreditsRemaining: usage?.remained_credits ?? null,
        periodEnd: usage?.end_date ?? null,
      };
    },
  };
}

export type PageFetcher = ReturnType<typeof createPageFetcher>;
