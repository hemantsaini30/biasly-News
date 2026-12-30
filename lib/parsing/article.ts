import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import { normalizeUrl, type ParserStrategy } from "@/lib/parsing/url-rules";

export type ParsedArticle = {
  /** The page declares itself an article through `og:type` or JSON-LD. */
  isArticle: boolean;
  isLive: boolean;
  title: string | null;
  canonicalUrl: string | null;
  imageUrl: string | null;
  /** ISO 8601. */
  publishedAt: string | null;
  paragraphs: string[];
  /** Share of the body's characters that are link text, 0 to 1. */
  linkRatio: number;
};

type JsonObject = Record<string, unknown>;
type Selection = ReturnType<CheerioAPI>;

const PAGE_NOISE = [
  "script, style, noscript, template, iframe, svg, form, button",
  "figure, figcaption, nav, aside, footer, [hidden], [aria-hidden='true']",
].join(", ");
/** Matched against each class name, id and component name of a block. */
const NOISE_NAME =
  /newsletter|subscri|sign-?up|related|recirc|most-?(viewed|read|popular)|trending|share(?!d)|social|promo|advert|sponsor|byline|author-?bio|breadcrumb|comments?$|caption|read-?more|load-?more|disclaimer|anti-?fraud|^ads?([-_]|$)|[-_]ads?([-_]|$)/i;
const NOISE_LINE =
  /^(advertisement$|(read|load) more\b|sign up (for|to)\b|subscribe (for|now|to)\b|follow us\b|share this\b|related:|watch:|listen:|click here\b|copyright (©|\d{4})|©|all rights reserved|more on this (story|topic)|most (viewed|read)\b|image source|getty images$|photo:|this material may not be published)/i;
/** Inline CSS or JavaScript that leaked into the text. */
const CODE_LINE = /\{[^{}]*:[^{}]*\}|function\s*\(|\b(window|document)\.\w+/;
/** A publisher's stand-in picture is not the article's image. */
const PLACEHOLDER_IMAGE =
  /\.svg$|placeholder|logo|favicon|sprite|blank|facebook-default|default[-_](wide|image|share|og)/i;
/** A body selector is good enough once it holds this much paragraph text. */
const MIN_CONTAINER_TEXT = 500;
const MAX_PARAGRAPH = 900;
const SENTENCES_PER_PARAGRAPH = 3;
const MAX_LINK_SHARE_PER_LINE = 0.7;

function collapse(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

/** Text of a metadata value, which may carry entities or markup. */
function plainText(value: unknown): string {
  if (typeof value !== "string") return "";
  return collapse(cheerio.load(value, null, false).text());
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonLdNodes($: CheerioAPI): JsonObject[] {
  const nodes: JsonObject[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (isObject(value)) {
      nodes.push(value);
      visit(value["@graph"]);
      visit(value.mainEntity);
    }
  };

  $("script[type='application/ld+json']").each((_, element) => {
    try {
      visit(JSON.parse($(element).text()));
    } catch {
      // A broken block is ignored; meta tags cover the same facts.
    }
  });

  return nodes;
}

function typesOf(node: JsonObject) {
  return [node["@type"]].flat().filter((type) => typeof type === "string");
}

function isArticleType(type: string) {
  return /(Article|BlogPosting)$/.test(type) && type !== "LiveBlogPosting";
}

function imageValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return imageValue(value[0]);
  if (isObject(value)) return imageValue(value.url ?? value.contentUrl);
  return "";
}

function meta($: CheerioAPI, name: string) {
  const selector = `meta[property='${name}'], meta[name='${name}'], meta[itemprop='${name}']`;
  return collapse($(selector).first().attr("content") ?? "");
}

function withoutSiteName(title: string, siteName: string) {
  const [head, ...rest] = title.split(/\s+\|\s+/);
  if (rest.length > 0) return head;

  const suffix = title.match(/\s+[-–—]\s+([^-–—]+)$/);
  return suffix && suffix[1].trim().toLowerCase() === siteName.toLowerCase()
    ? title.slice(0, suffix.index)
    : title;
}

function toImageUrl(value: string, pageUrl: string): string | null {
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value, pageUrl);
  } catch {
    return null;
  }

  const file = url.pathname.split("/").at(-1) ?? "";
  return /^https?:$/.test(url.protocol) && !PLACEHOLDER_IMAGE.test(file)
    ? url.toString()
    : null;
}

function toIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !/\d{4}/.test(value)) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function paragraphLength($: CheerioAPI, element: Selection) {
  return element
    .find("p")
    .toArray()
    .reduce((total, paragraph) => total + $(paragraph).text().length, 0);
}

/** The first selector that holds real text wins, else the fullest element. */
function bodyContainer($: CheerioAPI, bodySelector?: string): Selection {
  const selectors = [
    bodySelector,
    "[itemprop='articleBody']",
    "article",
    "main, [role='main']",
    "body",
  ].filter((selector) => selector !== undefined);
  let fullest: Selection = $("body");
  let fullestLength = 0;

  for (const selector of selectors) {
    for (const element of $(selector).toArray()) {
      const length = paragraphLength($, $(element));
      if (length > fullestLength) {
        fullest = $(element);
        fullestLength = length;
      }
    }
    if (fullestLength >= MIN_CONTAINER_TEXT) break;
  }

  return fullest;
}

/** Drops related, newsletter, share and similar blocks inside the body. */
function removeNoiseBlocks($: CheerioAPI, container: Selection) {
  const total = container.text().length;

  container.find("header").remove();
  container.find("*").each((_, element) => {
    const block = $(element);
    const names = [
      block.attr("class"),
      block.attr("id"),
      block.attr("data-testid"),
      block.attr("data-component"),
    ].flatMap((value) => value?.split(/\s+/) ?? []);

    // A block holding most of the text is the body, whatever it is called.
    if (
      names.some((name) => NOISE_NAME.test(name)) &&
      block.text().length <= total / 2
    ) {
      block.remove();
    }
  });
}

function splitLongParagraph(paragraph: string) {
  if (paragraph.length <= MAX_PARAGRAPH) return [paragraph];

  const sentences = [
    ...new Intl.Segmenter("en", { granularity: "sentence" }).segment(paragraph),
  ].map(({ segment }) => segment);
  const parts: string[] = [];

  for (let at = 0; at < sentences.length; at += SENTENCES_PER_PARAGRAPH) {
    parts.push(
      collapse(sentences.slice(at, at + SENTENCES_PER_PARAGRAPH).join("")),
    );
  }

  return parts;
}

/** Changes the document, so read all metadata before calling it. */
function extractBody($: CheerioAPI, bodySelector?: string) {
  $(PAGE_NOISE).not("html, body").remove();
  const container = bodyContainer($, bodySelector);
  removeNoiseBlocks($, container);
  container.find("br").replaceWith("\n");

  const elements = container
    .find("p")
    .toArray()
    .filter((element) => $(element).parents("p").length === 0);
  let linkLength = 0;
  let textLength = 0;

  const blocks = elements.flatMap((element) => {
    const text = $(element).text();
    const links = collapse($(element).find("a").text()).length;
    const length = collapse(text).length;
    linkLength += links;
    textLength += length;

    return links > length * MAX_LINK_SHARE_PER_LINE ? [] : text.split(/\n{2,}/);
  });

  // Some pages use no <p> at all.
  if (elements.length === 0) {
    container.find("div, li, section, blockquote, h2, h3").after("\n");
    blocks.push(...container.text().split(/\n+/));
  }

  const lines = blocks
    .map(collapse)
    .filter(
      (line) => line && !NOISE_LINE.test(line) && !CODE_LINE.test(line),
    );

  return {
    paragraphs: [...new Set(lines)].flatMap(splitLongParagraph),
    linkRatio: textLength > 0 ? linkLength / textLength : 0,
  };
}

export function parseArticle(
  html: string,
  pageUrl: string,
  strategy: ParserStrategy,
): ParsedArticle {
  const $ = cheerio.load(html);
  const nodes = jsonLdNodes($);
  const article = nodes.find((node) => typesOf(node).some(isArticleType));
  const siteName = meta($, "og:site_name");

  const title =
    plainText(article?.headline) ||
    withoutSiteName(meta($, "og:title"), siteName) ||
    collapse($("h1").first().text()) ||
    withoutSiteName(collapse($("title").first().text()), siteName);

  const canonical =
    $("link[rel='canonical']").first().attr("href") ||
    meta($, "og:url") ||
    (typeof article?.url === "string" ? article.url : "");

  const imageUrl =
    [
      imageValue(article?.image),
      meta($, "og:image"),
      meta($, "twitter:image"),
      $("article img[src]").first().attr("src") ?? "",
    ]
      .map((value) => toImageUrl(value, pageUrl))
      .find((url) => url !== null) ?? null;

  const publishedAt =
    [
      article?.datePublished,
      meta($, "article:published_time"),
      meta($, "datePublished"),
      meta($, "pubdate"),
      meta($, "publish-date"),
      $("article time[datetime], main time[datetime]").first().attr("datetime"),
    ]
      .map(toIsoDate)
      .find((date) => date !== null) ?? null;

  return {
    isArticle: article !== undefined || meta($, "og:type") === "article",
    isLive: nodes.some((node) => typesOf(node).includes("LiveBlogPosting")),
    title: title || null,
    canonicalUrl: canonical ? normalizeUrl(canonical, pageUrl) : null,
    imageUrl,
    publishedAt,
    ...extractBody($, strategy.bodySelector),
  };
}
