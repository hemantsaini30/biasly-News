/** Analyzes and embeds every pending article (`AGENTS.md` 19 and 20). */
import "server-only";
import {
  APICallError,
  RetryError,
  type EmbeddingModel,
  type LanguageModel,
} from "ai";
import {
  analyzeArticle,
  isInvalidOutput,
  type AnalyzableArticle,
} from "@/lib/ai/analyze-article";
import { embedArticle } from "@/lib/ai/embed-article";
import {
  ANALYSIS_MODEL,
  EMBEDDING_MODEL,
  getAnalysisModel,
  getEmbeddingModel,
} from "@/lib/ai/model";
import { createLogger, errorMessage } from "@/lib/pipeline/logger";
import type { AnalyzeOptions, AnalyzeSummary } from "@/lib/pipeline/types";
import {
  saveArticleAnalysis,
  saveArticleEmbedding,
} from "@/lib/supabase/queries/analyses";
import {
  getArticlesForAnalysis,
  getPendingArticles,
  type PendingArticleRef,
} from "@/lib/supabase/queries/articles";

const DEFAULT_BATCH_SIZE = 5;
const CONCURRENCY = 2;
/** No article is started after this, and calls are cut off at the deadline. */
const START_BUDGET_MS = 240_000;
/** Below the route's `maxDuration`, to leave time for the summary. */
const DEADLINE_MS = 285_000;

const { progress, record } = createLogger("analyze");

type Run = {
  summary: AnalyzeSummary;
  model: LanguageModel;
  embeddingModel: EmbeddingModel;
  signal: AbortSignal;
  startedAt: number;
  /** Set when no further article can succeed in this run. */
  stopReason?: string;
};

function batchSize() {
  const size = Number(process.env.ANALYSIS_BATCH_SIZE);
  return Number.isInteger(size) && size > 0 ? size : DEFAULT_BATCH_SIZE;
}

/** A message that is safe to hand to the caller, and whether to stop the run. */
function describeFailure(error: unknown, modelId: string) {
  if (isInvalidOutput(error)) {
    return { message: "The model returned invalid output", stop: false };
  }

  const cause = RetryError.isInstance(error) ? error.lastError : error;
  if (APICallError.isInstance(cause)) {
    const status = cause.statusCode;
    if (status === 429) {
      return { message: "Model rate limit or quota reached", stop: true };
    }
    // Google answers a bad key with 400.
    if (
      status === 401 ||
      status === 403 ||
      (status === 400 && /api key/i.test(cause.message))
    ) {
      return { message: "The model API key was refused", stop: true };
    }
    if (status === 404) {
      return { message: `Model ${modelId} is not available`, stop: true };
    }
    return { message: `Model request failed (${status ?? "no status"})`, stop: false };
  }

  return { message: "Unexpected error. See the server log.", stop: false };
}

async function processArticle(
  article: AnalyzableArticle,
  hasAnalysis: boolean,
  run: Run,
) {
  const { summary, model, embeddingModel, signal } = run;
  let modelId = ANALYSIS_MODEL;

  try {
    if (!hasAnalysis) {
      const analysis = await analyzeArticle(article, model, signal);
      const { status } = await saveArticleAnalysis(analysis);

      // Saved by another run, which also embeds it.
      if (status === "duplicate") {
        summary.skipped += 1;
        progress(`already analyzed ${article.id}`);
        return;
      }
      summary.analyzed += 1;
      progress(`analyzed "${article.title}" (${analysis.bias_label})`);
    }

    // Saved apart from the analysis, so a failure here does not lose it.
    modelId = EMBEDDING_MODEL;
    const embedding = await embedArticle(article, embeddingModel, signal);
    await saveArticleEmbedding(article.id, embedding);
    summary.embedded += 1;
    progress(`embedded "${article.title}"`);
  } catch (error) {
    // Cut off by the run deadline: the article just stays pending.
    if (signal.aborted) return;

    const { message, stop } = describeFailure(error, modelId);
    if (stop) run.stopReason ??= message;
    summary.failed += 1;
    summary.errors.push({ articleId: article.id, message });
    await record(
      "warn",
      "analyze.article_failed",
      `failed ${article.id}: ${message} (${errorMessage(error)})`,
      { articleId: article.id },
    );
  }
}

function canStart(run: Run) {
  return !run.stopReason && Date.now() - run.startedAt < START_BUDGET_MS;
}

async function processBatch(batch: PendingArticleRef[], run: Run) {
  const analyzed = new Set(
    batch.filter((item) => item.hasAnalysis).map((item) => item.id),
  );
  const queue = await getArticlesForAnalysis(batch.map((item) => item.id));
  const worker = async () => {
    while (canStart(run)) {
      const article = queue.shift();
      if (!article) return;
      await processArticle(article, analyzed.has(article.id), run);
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
}

function finalStatus({ summary, stopReason }: Run): AnalyzeSummary["status"] {
  if (summary.analyzed + summary.embedded === 0 && summary.failed > 0) {
    return "failed";
  }
  return summary.failed > 0 || stopReason ? "completed_with_errors" : "completed";
}

export async function runAnalysis({
  limit,
  articleIds,
  startedAt: requestStartedAt,
}: AnalyzeOptions = {}): Promise<AnalyzeSummary> {
  const startedAt = Date.now();
  const limitsFrom = requestStartedAt ?? startedAt;
  const model = getAnalysisModel();
  const embeddingModel = getEmbeddingModel();

  let pending = await getPendingArticles();
  let notPending = 0;
  if (articleIds) {
    const wanted = new Set(articleIds.map((id) => id.toLowerCase()));
    pending = pending.filter((item) => wanted.has(item.id));
    notPending = wanted.size - pending.length;
  }

  const run: Run = {
    model,
    embeddingModel,
    signal: AbortSignal.timeout(
      Math.max(0, limitsFrom + DEADLINE_MS - Date.now()),
    ),
    startedAt: limitsFrom,
    summary: {
      status: "completed",
      pendingFound: pending.length,
      analyzed: 0,
      embedded: 0,
      skipped: notPending,
      failed: 0,
      remaining: 0,
      batches: 0,
      model: ANALYSIS_MODEL,
      durationMs: 0,
      errors: [],
    },
  };
  const { summary } = run;
  const selected = pending.slice(0, limit);
  const size = batchSize();

  await record(
    "info",
    "analyze.started",
    `Analysis started: ${pending.length} pending, ${selected.length} selected`,
    { pending: pending.length, selected: selected.length, model: ANALYSIS_MODEL },
  );

  for (let from = 0; from < selected.length && canStart(run); from += size) {
    const before = { ...summary };
    summary.batches += 1;
    await processBatch(selected.slice(from, from + size), run);

    const counts = {
      analyzed: summary.analyzed - before.analyzed,
      embedded: summary.embedded - before.embedded,
      skipped: summary.skipped - before.skipped,
      failed: summary.failed - before.failed,
    };
    await record(
      "info",
      "analyze.batch_completed",
      `batch ${summary.batches}: ${counts.analyzed} analyzed, ${counts.embedded} embedded, ${counts.skipped} skipped, ${counts.failed} failed`,
      { batch: summary.batches, ...counts },
    );
  }

  // Skips for ids that were never pending do not count against what remains.
  summary.remaining =
    pending.length - summary.embedded - (summary.skipped - notPending);
  summary.status = finalStatus(run);
  summary.durationMs = Date.now() - startedAt;

  await record(
    summary.status === "failed" ? "error" : "info",
    summary.status === "failed" ? "analyze.failed" : "analyze.completed",
    `Analysis ${summary.status}: ${summary.analyzed} analyzed, ${summary.embedded} embedded, ${summary.skipped} skipped, ${summary.failed} failed, ${summary.remaining} remaining${run.stopReason ? `. Stopped: ${run.stopReason}` : ""}`,
    summary,
  );
  progress(`Summary: ${JSON.stringify(summary, null, 2)}`);

  return summary;
}
