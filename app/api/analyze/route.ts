import { z } from "zod";
import { hasAdminSecret } from "@/lib/api/admin-auth";
import { runAnalysis } from "@/lib/pipeline/analyze";
import { errorMessage } from "@/lib/pipeline/logger";

export const maxDuration = 300;

const bodySchema = z.strictObject({
  limit: z.int().min(1).optional(),
  articleIds: z.array(z.uuid()).min(1).max(100).optional(),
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
      'Body must be { "limit"?: positive integer, "articleIds"?: 1-100 UUIDs }',
    );
  }

  try {
    const summary = await runAnalysis(body);
    return Response.json(summary, {
      status: summary.status === "failed" ? 500 : 200,
    });
  } catch (error) {
    console.error(`[analyze] ${errorMessage(error)}`);
    return failure(500, "Analysis failed. See the server log.");
  }
}
