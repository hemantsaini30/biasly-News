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
