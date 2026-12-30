import type { FallbackReport } from "@/lib/scraping/fetch-page";

export type ScrapeOptions = {
  /** Stored source names. Every active source when omitted. */
  sourceNames?: string[];
  limitPerSource?: number;
};

export type RunStatus = "completed" | "completed_with_errors" | "failed";

export type ScrapeSummary = {
  status: RunStatus;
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

export type AnalyzeOptions = {
  /** At most this many articles. Every pending one when omitted. */
  limit?: number;
  /** Only these articles, and of them only the pending ones. */
  articleIds?: string[];
};

export type AnalyzeSummary = {
  status: RunStatus;
  pendingFound: number;
  /** New analyses saved. */
  analyzed: number;
  /** Embeddings saved, for new and earlier analyses. */
  embedded: number;
  /** Requested articles that were not pending, and analyses saved meanwhile. */
  skipped: number;
  failed: number;
  /** Still without an analysis or embedding when the run ended. */
  remaining: number;
  batches: number;
  model: string;
  durationMs: number;
  errors: { articleId: string; message: string }[];
};
