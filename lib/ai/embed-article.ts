import "server-only";
import type { GoogleEmbeddingModelOptions } from "@ai-sdk/google";
import { embed, type EmbeddingModel } from "ai";
import type { AnalyzableArticle } from "@/lib/ai/analyze-article";
import { EMBEDDING_DIMENSIONS } from "@/lib/ai/model";

/** Keeps the input within the model's 2,048 token limit. */
const MAX_INPUT_CHARS = 6_000;
const CALL_TIMEOUT_MS = 30_000;

/** A vector ready to save. Throws rather than return one of the wrong size. */
export async function embedArticle(
  article: AnalyzableArticle,
  model: EmbeddingModel,
  abortSignal: AbortSignal,
): Promise<number[]> {
  const { embedding } = await embed({
    model,
    value: `${article.title}\n\n${article.raw_text}`.slice(0, MAX_INPUT_CHARS),
    providerOptions: {
      google: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
        taskType: "SEMANTIC_SIMILARITY",
      } satisfies GoogleEmbeddingModelOptions,
    },
    abortSignal: AbortSignal.any([
      abortSignal,
      AbortSignal.timeout(CALL_TIMEOUT_MS),
    ]),
  });

  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Expected ${EMBEDDING_DIMENSIONS} dimensions, got ${embedding.length}`);
  }

  return embedding;
}
