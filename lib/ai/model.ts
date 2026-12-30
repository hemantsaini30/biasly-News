import "server-only";
import { createGoogle } from "@ai-sdk/google";

export const ANALYSIS_MODEL = "gemini-3.5-flash-lite";

export class MissingApiKeyError extends Error {}

export function getAnalysisModel() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    throw new MissingApiKeyError(
      "Missing environment variable GOOGLE_AI_API_KEY",
    );
  }

  return createGoogle({ apiKey })(ANALYSIS_MODEL);
}
