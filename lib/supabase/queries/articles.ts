import "server-only";
import type { NewsCardArticle } from "@/components/news/news-card";
import type { ArticleDetail } from "@/lib/news/types";
import { isDuplicate, queryError } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/server";
import type { ArticleRow, NewArticle } from "@/lib/supabase/types";

const HOME_ARTICLE_LIMIT = 30;
/** Keeps `.in()` filters, and so request URLs, short. */
const IN_FILTER_SIZE = 15;
/** At most the Data API's default row limit. */
const PAGE_SIZE = 1000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// `!inner` drops articles that have no analysis row.
const CARD_COLUMNS = `
  id, title, image_url, published_at,
  sources!inner(name),
  article_analyses!inner(
    sentiment_label, bias_label,
    left_percentage, center_percentage, right_percentage, confidence
  )
` as const;

const DETAIL_COLUMNS = `
  id, title, image_url, published_at, raw_text, analyzed_at,
  sources!inner(name),
  article_analyses!inner(
    sentiment_label, bias_label,
    left_percentage, center_percentage, right_percentage, confidence,
    summary, sentiment_score, framing_notes, loaded_terms, disclaimer
  )
` as const;

export type PendingArticle = Pick<ArticleRow, "id" | "title" | "raw_text">;

export type InsertArticleResult =
  | { status: "inserted"; id: string }
  | { status: "duplicate" };

function chunk<T>(items: T[], size: number) {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

/** Newest analyzed articles, for the home feed. */
export async function getHomeArticles(): Promise<NewsCardArticle[]> {
  const { data, error } = await getSupabase()
    .from("articles")
    .select(CARD_COLUMNS)
    .not("analyzed_at", "is", null)
    .order("published_at", { ascending: false })
    .order("id")
    .limit(HOME_ARTICLE_LIMIT);

  if (error) throw queryError("getHomeArticles", error);

  return data.map(({ sources, article_analyses, ...article }) => ({
    ...article,
    ...article_analyses,
    source_name: sources.name,
  }));
}

/** `null` when the article is unknown or not analyzed yet. */
export async function getArticleById(id: string): Promise<ArticleDetail | null> {
  if (!UUID_PATTERN.test(id)) return null;

  const { data, error } = await getSupabase()
    .from("articles")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .not("analyzed_at", "is", null)
    .maybeSingle();

  if (error) throw queryError("getArticleById", error);
  if (!data) return null;

  const { sources, article_analyses, analyzed_at, ...article } = data;
  if (!analyzed_at) return null;

  return {
    ...article,
    ...article_analyses,
    analyzed_at,
    source_name: sources.name,
  };
}

/** Public on the home cards, so page metadata may read it before sign-in. */
export async function getArticleTitle(id: string): Promise<string | null> {
  if (!UUID_PATTERN.test(id)) return null;

  const { data, error } = await getSupabase()
    .from("articles")
    .select("title, article_analyses!inner(article_id)")
    .eq("id", id)
    .not("analyzed_at", "is", null)
    .maybeSingle();

  if (error) throw queryError("getArticleTitle", error);
  return data?.title ?? null;
}

/** Which of `urls` are stored already, as an original or a canonical URL. */
export async function getExistingUrls(urls: string[]): Promise<Set<string>> {
  const existing = new Set<string>();

  for (const batch of chunk([...new Set(urls)], IN_FILTER_SIZE)) {
    for (const column of ["original_url", "canonical_url"] as const) {
      const { data, error } = await getSupabase()
        .from("articles")
        .select("original_url, canonical_url")
        .in(column, batch);

      if (error) throw queryError("getExistingUrls", error);
      for (const row of data) existing.add(row[column]);
    }
  }

  return existing;
}

/** Append-only: a URL that is stored already is reported, never overwritten. */
export async function insertArticle(
  article: NewArticle,
): Promise<InsertArticleResult> {
  const { data, error } = await getSupabase()
    .from("articles")
    .insert(article)
    .select("id")
    .single();

  if (error) {
    if (isDuplicate(error)) return { status: "duplicate" };
    throw queryError("insertArticle", error);
  }

  return { status: "inserted", id: data.id };
}

/**
 * Articles with no analysis row, oldest first. All of them unless `limit` is
 * given. `analyzed_at` is not trusted: it survives if an analysis is deleted.
 */
export async function getPendingArticles(
  limit = Number.POSITIVE_INFINITY,
): Promise<PendingArticle[]> {
  const ids: string[] = [];

  // Find the ids first, so article bodies are only downloaded when needed.
  for (let from = 0; ids.length < limit; ) {
    const { data, error } = await getSupabase()
      .from("articles")
      .select("id, article_analyses(article_id)")
      .order("scraped_at")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw queryError("getPendingArticles", error);
    if (data.length === 0) break;

    for (const row of data) {
      if (row.article_analyses === null) ids.push(row.id);
    }
    from += data.length;
  }

  const pending: PendingArticle[] = [];

  for (const batch of chunk(ids.slice(0, limit), IN_FILTER_SIZE)) {
    const { data, error } = await getSupabase()
      .from("articles")
      .select("id, title, raw_text")
      .in("id", batch)
      .order("scraped_at")
      .order("id");

    if (error) throw queryError("getPendingArticles", error);
    pending.push(...data);
  }

  return pending;
}
