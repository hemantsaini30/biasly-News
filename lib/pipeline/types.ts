import type { FallbackReport } from "@/lib/scraping/fetch-page";

export type ScrapeOptions = {
  /** Stored source names. Every active source when omitted. */
  sourceNames?: string[];
  limitPerSource?: number;
};

export type ScrapeStatus = "completed" | "completed_with_errors" | "failed";

export type ScrapeSummary = {
  status: ScrapeStatus;
  sourcesChecked: number;
  candidatesFound: number;
  candidatesRejected: number;
  duplicatesSkipped: number;
  detailPagesScraped: number;
  articlesInserted: number;
  articlesRejected: number;
  articlesFailed: number;
  durationMs: number;
  /** Rejections before and after the detail scrape, counted by reason. */
  rejectionReasons: Record<string, number>;
  sourceErrors: { source: string; message: string }[];
  /** ScrapingAnt use. `null` only while the run is still going. */
  fallback: FallbackReport | null;
};
