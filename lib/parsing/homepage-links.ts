import * as cheerio from "cheerio";
import { normalizeUrl } from "@/lib/parsing/url-rules";

const HIDDEN_OR_CHROME = [
  "script, style, noscript, template, nav, aside",
  "[hidden], [aria-hidden='true']",
  "[role='navigation'], [role='banner'], [role='contentinfo']",
  "[style*='display:none'], [style*='display: none']",
].join(", ");

const HEADINGS = "h1, h2, h3, h4";
const STORY_CARD = [
  "article",
  "[class*='card' i], [class*='story' i], [class*='teaser' i]",
  "[class*='headline' i], [class*='promo' i]",
  "[data-testid*='card' i], [data-testid*='headline' i]",
].join(", ");
/** Link text this long reads as a headline, not as a menu label. */
const HEADLINE_WORDS = 5;

function wordCount(text: string | undefined) {
  return text?.trim().split(/\s+/).filter(Boolean).length ?? 0;
}

/** Links from the story cards and headlines of a homepage, in page order. */
export function extractStoryLinks(html: string, pageUrl: string): string[] {
  const $ = cheerio.load(html);

  $(HIDDEN_OR_CHROME).not("html, body").remove();
  // A card's own <header> or <footer> may hold its headline, so keep those.
  $("header, footer")
    .filter((_, element) => $(element).closest("article").length === 0)
    .remove();

  const linksIn = (rootSelector: string) => {
    // Keyed without the trailing slash, so both spellings count once.
    const links = new Map<string, string>();

    $(rootSelector)
      .find("a[href]")
      .each((_, element) => {
        const anchor = $(element);
        const isStory =
          anchor.closest(HEADINGS).length > 0 ||
          anchor.find(HEADINGS).length > 0 ||
          anchor.closest(STORY_CARD).length > 0 ||
          wordCount(anchor.text()) >= HEADLINE_WORDS ||
          wordCount(anchor.attr("aria-label")) >= HEADLINE_WORDS;
        if (!isStory) return;

        const url = normalizeUrl(anchor.attr("href") ?? "", pageUrl);
        if (!url) return;

        const key = url.replace(/\/$/, "");
        if (!links.has(key)) links.set(key, url);
      });

    return [...links.values()];
  };

  const fromMain = linksIn("main, [role='main']");
  return fromMain.length > 0 ? fromMain : linksIn("body");
}
