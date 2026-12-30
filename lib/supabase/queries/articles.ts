import "server-only";
import type { NewsCardArticle } from "@/components/news/news-card";
import { HOME_PAGE_SIZE } from "@/lib/news/pagination";
import type { ArticleDetail, RelatedArticle } from "@/lib/news/types";
import { isDuplicate, queryError } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/server";
import type { ArticleRow, NewArticle } from "@/lib/supabase/types";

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
    summary, sentiment_score, framing_notes, loaded_terms, disclaimer,
    embedding
  )
` as const;

export type PendingArticle = Pick<ArticleRow, "id" | "title" | "raw_text">;

export type PendingArticleRef = {
  id: string;
  /** Only the embedding is missing. */
  hasAnalysis: boolean;
};

export type InsertArticleResult =
  | { status: "inserted"; id: string }
  | { status: "duplicate" };

function chunk<T>(items: T[], size: number) {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

/**
 * One page of analyzed articles, newest first, for the home feed. A page past
 * the end gives the last one.
 */
export async function getHomeArticles(requestedPage: number): Promise<{
  articles: NewsCardArticle[];
  page: number;
  totalPages: number;
}> {
  // Counted first: the Data API rejects a range that starts past the end.
  const { count, error: countError } = await getSupabase()
    .from("articles")
    .select(CARD_COLUMNS, { count: "exact", head: true })
    .not("analyzed_at", "is", null);

  if (countError) throw queryError("getHomeArticles", countError);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / HOME_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const from = (page - 1) * HOME_PAGE_SIZE;

  const { data, error } = await getSupabase()
    .from("articles")
    .select(CARD_COLUMNS)
    .not("analyzed_at", "is", null)
    .order("published_at", { ascending: false })
    .order("id")
    .range(from, from + HOME_PAGE_SIZE - 1);

  if (error) throw queryError("getHomeArticles", error);

  const articles = data.map(({ sources, article_analyses, ...article }) => ({
    ...article,
    ...article_analyses,
    source_name: sources.name,
  }));
  return { articles, page, totalPages };
}

/**
 * `null` when the article is unknown or not analyzed yet. The embedding is kept
 * apart from the article, so it is not handed to the page's components.
 */
export async function getArticleById(
  id: string,
): Promise<{ article: ArticleDetail; embedding: string | null } | null> {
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

  const { embedding, ...analysis } = article_analyses;

  return {
    article: {
      ...article,
      ...analysis,
      analyzed_at,
      source_name: sources.name,
    },
    embedding,
  };
}

/** The most similar analyzed articles, closest first. */
export async function getRelatedArticles(
  articleId: string,
  embedding: string,
): Promise<RelatedArticle[]> {
  const { data, error } = await getSupabase().rpc("match_related_articles", {
    p_article_id: articleId,
    p_embedding: embedding,
  });

  if (error) throw queryError("getRelatedArticles", error);
  return data;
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

/** Ids of the analyses saved without an embedding. */
async function getUnembeddedIds(): Promise<Set<string>> {
  const ids = new Set<string>();

  for (let from = 0; ; ) {
    const { data, error } = await getSupabase()
      .from("article_analyses")
      .select("article_id")
      .is("embedding", null)
      .order("article_id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw queryError("getUnembeddedIds", error);
    if (data.length === 0) return ids;

    for (const row of data) ids.add(row.article_id);
    from += data.length;
  }
}

/**
 * Articles with no analysis row or no embedding, oldest first. `analyzed_at` is
 * not trusted: it survives if an analysis is deleted.
 */
export async function getPendingArticles(): Promise<PendingArticleRef[]> {
  const unembedded = await getUnembeddedIds();
  const pending: PendingArticleRef[] = [];

  for (let from = 0; ; ) {
    const { data, error } = await getSupabase()
      .from("articles")
      .select("id, article_analyses(article_id)")
      .order("scraped_at")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw queryError("getPendingArticles", error);
    if (data.length === 0) return pending;

    for (const row of data) {
      const hasAnalysis = row.article_analyses !== null;
      if (!hasAnalysis || unembedded.has(row.id)) {
        pending.push({ id: row.id, hasAnalysis });
      }
    }
    from += data.length;
  }
}

/** The text of the given articles, to analyze them. */
export async function getArticlesForAnalysis(
  ids: string[],
): Promise<PendingArticle[]> {
  const articles: PendingArticle[] = [];

  for (const batch of chunk(ids, IN_FILTER_SIZE)) {
    const { data, error } = await getSupabase()
      .from("articles")
      .select("id, title, raw_text")
      .in("id", batch)
      .order("scraped_at")
      .order("id");

    if (error) throw queryError("getArticlesForAnalysis", error);
    articles.push(...data);
  }

  return articles;
}
