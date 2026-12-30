import { connection } from "next/server";
import { isCronRequest } from "@/lib/api/cron-auth";
import { runCronPipeline } from "@/lib/pipeline/cron";

export const maxDuration = 300;

/** Called by Vercel Cron only, which always sends `GET`. */
export async function GET(request: Request) {
  // Never prerendered: every call has to run the pipeline.
  await connection();

  if (!isCronRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await runCronPipeline();
  return Response.json(summary, {
    status: summary.status === "failed" ? 500 : 200,
  });
}
