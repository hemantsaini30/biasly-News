/** Which URLs may be fetched and stored as articles (`AGENTS.md` 9, 11, 12). */

export type ParserStrategy = {
  /** Replaces the generic article shape check. Matched against the URL path. */
  articlePath?: RegExp;
  /** CSS selector of the element holding the article body. */
  bodySelector?: string;
};

/**
 * Keyed by `sources.parser_strategy`. Add a source here only when the generic
 * rules are not enough.
 */
const STRATEGIES: Partial<Record<string, ParserStrategy>> = {};

export function getStrategy(name: string | null): ParserStrategy {
  return (name ? STRATEGIES[name] : undefined) ?? {};
}

const TRACKING_PARAM =
  /^(utm_.*|at_.*|ns_.*|mc_[ce]id|fbclid|gclid|cmp|cmpid|ocid|icid|intcmp|smid|ref|ref_src|guccounter|taid)$/i;

// The non-article reject list, as path segments.
const NON_ARTICLE_SEGMENTS = new Set(
  (
    "category categories section sections topic topics tag tags " +
    "author authors profile profiles staff search " +
    "show shows program programs programme programmes podcast podcasts " +
    "live liveblog live-news live-updates " +
    "game games puzzle puzzles crossword crosswords " +
    "product products review reviews shop shopping store deals coupons " +
    "newsletter newsletters subscribe subscription subscriptions " +
    "about about-us contact contact-us help support privacy terms careers " +
    "advertise corporate"
  ).split(" "),
);
/** Dated stories can live under these: `/sections/health/2026/01/05/...`. */
const SECTION_SEGMENTS = new Set(["section", "sections"]);
const NON_ARTICLE_SUBDOMAIN =
  /^(shop|store|subscribe|account|help|support|games|podcasts|newsletters|jobs|careers|about|corporate)\./;
const UTILITY_SLUG =
  /(privacy-(policy|notice)|terms-(of|and)-|cookie-(policy|notice)|^about-us|^contact-us)/;
const FILE_EXTENSION = /\.(pdf|jpe?g|png|gif|webp|svg|mp3|mp4|xml|json|zip)$/;
const DATE_IN_PATH =
  /(^|[/-])20\d{2}[/-](\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[/-]\d{1,2}([/-]|$)/;
const NUMERIC_ID = /\d{5,}/;
/** An opaque ID after `/articles/`, such as `/news/articles/c0jz1abcd2eo`. */
const CODE_ID = /\/articles?\/(?=[a-z]*\d)[a-z0-9]{8,}$/;
const MIN_SLUG_WORDS = 4;

/** An absolute web URL without fragment or tracking parameters. */
export function normalizeUrl(href: string, baseUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(href.trim(), baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  url.hash = "";
  url.username = "";
  url.password = "";
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  }

  return url.toString();
}

function host(url: URL) {
  return url.hostname.replace(/^www\./, "");
}

function trimmedPath(url: URL) {
  return url.pathname.toLowerCase().replace(/\/+$/, "");
}

/** Why the path of `url` is not an article's, or `null` if it looks like one. */
export function pathRejection(
  url: string,
  strategy: ParserStrategy,
): string | null {
  const path = trimmedPath(new URL(url));
  if (/^(\/index\.[a-z]+)?$/.test(path)) return "homepage";
  if (FILE_EXTENSION.test(path)) return "file, not a page";

  const segments = path.split("/").filter(Boolean);
  const dated = DATE_IN_PATH.test(path);
  const slug = (segments.at(-1) ?? "").replace(/\.[a-z0-9]{2,5}$/, "");
  const isNonArticle = segments.some(
    (segment) =>
      NON_ARTICLE_SEGMENTS.has(segment.replace(/\.html?$/, "")) &&
      !(dated && SECTION_SEGMENTS.has(segment)),
  );

  if (isNonArticle || UTILITY_SLUG.test(slug)) return "non-article page";

  if (strategy.articlePath) {
    return strategy.articlePath.test(path)
      ? null
      : "not the source's article pattern";
  }

  const words = slug.split(/[-_]+/).filter((word) => /[a-z]/.test(word)).length;
  const looksLikeArticle =
    words >= MIN_SLUG_WORDS ||
    (dated && words >= 2) ||
    NUMERIC_ID.test(segments.slice(-2).join("/")) ||
    CODE_ID.test(path);

  return looksLikeArticle ? null : "path does not look like an article";
}

/** Why a homepage link must not be fetched, or `null` if it may be. */
export function candidateRejection(
  url: string,
  homepageUrl: string,
  strategy: ParserStrategy,
): string | null {
  const link = new URL(url);
  const home = new URL(homepageUrl);
  const linkHost = host(link);
  const homeHost = host(home);

  const sameSite =
    linkHost === homeHost ||
    linkHost.endsWith(`.${homeHost}`) ||
    homeHost.endsWith(`.${linkHost}`);

  if (!sameSite) return "off-site link";
  if (linkHost === homeHost && trimmedPath(link) === trimmedPath(home)) {
    return "homepage";
  }
  if (linkHost !== homeHost && NON_ARTICLE_SUBDOMAIN.test(linkHost)) {
    return "non-article page";
  }

  return pathRejection(url, strategy);
}
