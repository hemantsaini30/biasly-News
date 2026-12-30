import "server-only";
import { isDuplicate, queryError } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/server";
import type { NewArticleAnalysis } from "@/lib/supabase/types";

/**
 * Saves a validated analysis. The database marks the article analyzed in the
 * same transaction. An existing analysis is kept.
 */
export async function saveArticleAnalysis(
  analysis: NewArticleAnalysis,
): Promise<{ status: "saved" | "duplicate" }> {
  const { error } = await getSupabase()
    .from("article_analyses")
    .insert(analysis);

  if (error) {
    if (isDuplicate(error)) return { status: "duplicate" };
    throw queryError("saveArticleAnalysis", error);
  }

  return { status: "saved" };
}

/** The database marks the article analyzed in the same transaction. */
export async function saveArticleEmbedding(
  articleId: string,
  embedding: number[],
): Promise<void> {
  const { error } = await getSupabase()
    .from("article_analyses")
    .update({ embedding: JSON.stringify(embedding) })
    .eq("article_id", articleId)
    .select("article_id")
    .single();

  if (error) throw queryError("saveArticleEmbedding", error);
}
