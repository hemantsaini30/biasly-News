import type { NewsCardArticle } from "@/components/news/news-card";

/** Field names follow the `articles` and `article_analyses` columns. */
export type ArticleDetail = NewsCardArticle & {
  /** Paragraphs are separated by a blank line. */
  raw_text: string;
  /** ISO 8601. */
  analyzed_at: string;
  /** One point per line. */
  summary: string;
  /** -1 to 1. */
  sentiment_score: number;
  framing_notes: string;
  loaded_terms: string[];
  disclaimer: string;
};

export type RelatedArticle = Pick<
  ArticleDetail,
  "id" | "title" | "source_name" | "image_url" | "published_at" | "raw_text"
>;
