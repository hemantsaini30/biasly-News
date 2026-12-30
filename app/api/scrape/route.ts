import { z } from "zod";
import { hasAdminSecret } from "@/lib/api/admin-auth";
import { errorMessage } from "@/lib/pipeline/logger";
import {
  MAX_LIMIT_PER_SOURCE,
  NoActiveSourcesError,
  runScrape,
  UnknownSourceError,
} from "@/lib/pipeline/scrape";

export const maxDuration = 300;

const bodySchema = z.strictObject({
  sources: z.array(z.string().trim().min(1)).min(1).optional(),
  limitPerSource: z.int().min(1).max(MAX_LIMIT_PER_SOURCE).optional(),
});

function failure(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** The body is optional. `null` when it is present but not valid. */
async function readBody(request: Request) {
  const text = await request.text();

  try {
    const body = bodySchema.safeParse(text.trim() ? JSON.parse(text) : {});
    return body.success ? body.data : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!hasAdminSecret(request)) return failure(401, "Unauthorized");

  const body = await readBody(request);
  if (!body) {
    return failure(
      400,
      `Body must be { "sources"?: string[], "limitPerSource"?: 1-${MAX_LIMIT_PER_SOURCE} }`,
    );
  }

  try {
    const summary = await runScrape({
      sourceNames: body.sources,
      limitPerSource: body.limitPerSource,
    });
    return Response.json(summary, {
      status: summary.status === "failed" ? 500 : 200,
    });
  } catch (error) {
    if (error instanceof UnknownSourceError) return failure(400, error.message);
    if (error instanceof NoActiveSourcesError) {
      return failure(409, error.message);
    }

    console.error(`[scrape] ${errorMessage(error)}`);
    return failure(500, "Scrape failed. See the server log.");
  }
}
