import "server-only";
import { createGoogle } from "@ai-sdk/google";

export const ANALYSIS_MODEL = "gemini-3.5-flash-lite";

export const EMBEDDING_MODEL = "gemini-embedding-001";
/** Must match `article_analyses.embedding` in `supabase/schema.sql`. */
export const EMBEDDING_DIMENSIONS = 1536;

export class MissingApiKeyError extends Error {}

function getGoogle() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    throw new MissingApiKeyError(
      "Missing environment variable GOOGLE_AI_API_KEY",
    );
  }

  return createGoogle({ apiKey });
}

export function getAnalysisModel() {
  return getGoogle()(ANALYSIS_MODEL);
}

export function getEmbeddingModel() {
  return getGoogle().embedding(EMBEDDING_MODEL);
}
