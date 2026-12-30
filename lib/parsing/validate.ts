/** The article content gate (`AGENTS.md` 9 and 13). */
import type { ParsedArticle } from "@/lib/parsing/article";
import { pathRejection, type ParserStrategy } from "@/lib/parsing/url-rules";
import type { NewArticle } from "@/lib/supabase/types";

export type ArticleFields = Pick<
  NewArticle,
  "canonical_url" | "title" | "image_url" | "published_at" | "raw_text"
>;

export type Validation =
  | { ok: true; article: ArticleFields }
  | { ok: false; reason: string };

type Context = {
  url: string;
  sourceName: string;
  strategy: ParserStrategy;
};

const MIN_PARAGRAPHS = 3;
const MIN_PARAGRAPH_LENGTH = 60;
const MIN_PARAGRAPH_WORDS = 10;
const MIN_BODY_LENGTH = 900;
const MIN_TITLE_LENGTH = 15;
const MIN_TITLE_WORDS = 3;
const MAX_LINK_RATIO = 0.5;
const MAX_UNPUNCTUATED_SHARE = 0.6;
/** Allows for a publisher's clock being a little ahead. */
const CLOCK_SKEW_MS = 60 * 60 * 1000;

const GENERIC_TITLE =
  /^((the )?(latest|breaking|top) )?((world|us|uk|business|politics|sports?) )?(news|headlines|stories)( (and|&) \w+)?$/i;
const LIVE_TITLE = /^live\b|\blive (updates|blog|news)\b/i;
const SENTENCE_END = /[.!?…:"'”’)\]]$/;

function wordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}

function isSpecificTitle(title: string, sourceName: string) {
  return (
    title.length >= MIN_TITLE_LENGTH &&
    wordCount(title) >= MIN_TITLE_WORDS &&
    !GENERIC_TITLE.test(title) &&
    title.toLowerCase() !== sourceName.toLowerCase()
  );
}

function bodyRejection({ paragraphs, linkRatio }: ParsedArticle) {
  if (linkRatio > MAX_LINK_RATIO) return "body is mostly links";

  const unpunctuated = paragraphs.filter((line) => !SENTENCE_END.test(line));
  if (unpunctuated.length > paragraphs.length * MAX_UNPUNCTUATED_SHARE) {
    return "body is mostly headlines or captions";
  }

  const meaningful = paragraphs.filter(
    (line) =>
      line.length >= MIN_PARAGRAPH_LENGTH &&
      wordCount(line) >= MIN_PARAGRAPH_WORDS,
  );
  const length = paragraphs.reduce((total, line) => total + line.length, 0);

  return meaningful.length >= MIN_PARAGRAPHS || length >= MIN_BODY_LENGTH
    ? null
    : "body too short";
}

export function validateArticle(
  parsed: ParsedArticle,
  { url, sourceName, strategy }: Context,
): Validation {
  const reject = (reason: string): Validation => ({ ok: false, reason });
  const { title, canonicalUrl, imageUrl, publishedAt } = parsed;

  if (parsed.isLive || (title && LIVE_TITLE.test(title))) {
    return reject("live page");
  }
  if (!parsed.isArticle) return reject("page is not marked as an article");
  if (canonicalUrl && pathRejection(canonicalUrl, strategy)) {
    return reject("canonical URL is not an article");
  }
  if (!title || !isSpecificTitle(title, sourceName)) {
    return reject("generic or missing title");
  }
  if (!imageUrl) return reject("missing image");
  if (!publishedAt) return reject("missing published date");
  if (Date.parse(publishedAt) > Date.now() + CLOCK_SKEW_MS) {
    return reject("published date is in the future");
  }

  const bodyProblem = bodyRejection(parsed);
  if (bodyProblem) return reject(bodyProblem);

  return {
    ok: true,
    article: {
      canonical_url: canonicalUrl ?? url,
      title,
      image_url: imageUrl,
      published_at: publishedAt,
      raw_text: parsed.paragraphs.join("\n\n"),
    },
  };
}
