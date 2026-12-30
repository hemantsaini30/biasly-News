/** The automatic run: scrape, then analyze (`AGENTS.md` 18). */
import "server-only";
import { runAnalysis } from "@/lib/pipeline/analyze";
import { createLogger, errorMessage } from "@/lib/pipeline/logger";
import { NoActiveSourcesError, runScrape } from "@/lib/pipeline/scrape";
import type {
  CronSummary,
  RunStatus,
  StepFailure,
} from "@/lib/pipeline/types";

/** Scraping starts nothing after this. The rest of the request is analysis. */
const SCRAPE_BUDGET_MS = 150_000;

const { progress, record } = createLogger("cron");

/** Runs one step so that its failure never stops the next one. */
async function runStep<T extends { status: RunStatus }>(
  name: string,
  step: () => Promise<T>,
): Promise<T | StepFailure> {
  try {
    return await step();
  } catch (error) {
    await record(
      "error",
      "cron.step_failed",
      `${name} failed: ${errorMessage(error)}`,
      { step: name },
    );
    return {
      error:
        error instanceof NoActiveSourcesError
          ? error.message
          : "Unexpected error. See the server log.",
    };
  }
}

function combinedStatus(steps: ({ status: RunStatus } | StepFailure)[]) {
  const statuses = steps.map((step) =>
    "status" in step ? step.status : "failed",
  );

  if (statuses.every((status) => status === "failed")) return "failed";
  return statuses.every((status) => status === "completed")
    ? "completed"
    : "completed_with_errors";
}

export async function runCronPipeline(): Promise<CronSummary> {
  const startedAt = Date.now();
  await record("info", "cron.started", "Cron pipeline started");

  const scrape = await runStep("scrape", () =>
    runScrape({ timeBudgetMs: SCRAPE_BUDGET_MS }),
  );
  const analysis = await runStep("analysis", () => runAnalysis({ startedAt }));

  const summary: CronSummary = {
    status: combinedStatus([scrape, analysis]),
    scrape,
    analysis,
    durationMs: Date.now() - startedAt,
  };
  const failed = summary.status === "failed";

  await record(
    failed ? "error" : "info",
    failed ? "cron.failed" : "cron.completed",
    `Cron pipeline ${summary.status} in ${Math.round(summary.durationMs / 1000)} s`,
    summary,
  );
  progress(`Summary: ${JSON.stringify(summary, null, 2)}`);

  return summary;
}
