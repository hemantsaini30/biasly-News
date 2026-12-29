# Prompt: biasly news details page UI

## Goal

Build the news details page (`/news/[id]`) from the attached mockup: header, article (title, image, framing distribution, body), analysis sidebar, related articles, newsletter banner, and footer.

UI only. No database, auth, scraping, scheduler, AI, or vector work.

## Skills read

- `AGENTS.md`
- None of the four approved skills apply (no auth, database, scraping, or AI work).
- Next.js docs: `app/api-reference/file-conventions/dynamic-routes.md` and `not-found.md`, `app/api-reference/functions/generate-static-params.md`. Read `generate-metadata.md` before writing the page title.

## Existing code inspected

- `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `next.config.ts` (`cacheComponents`, `partialPrefetching`).
- `components/layout/`: `SiteHeader` (always renders the topic bar and marks Home active), `SiteFooter`, `TopBar`, `TopicBar`.
- `components/news/`: `NewsCard` (links to `/news/<id>` with `prefetch={false}`), `ArticleCard`, `BiasMeter`.
- `components/ui/`: `Button`, `Container`, `Chip`. `lib/utils.ts`.
- `lib/sample/home-articles.ts` (12 sample stories), `public/sample/`.
- `prompts/home-page-ui.md`, `prompts/design-system.md`.

## Decisions and assumptions

### For the owner to confirm

The mockup shows data that biasly does not have. `AGENTS.md` sections 7 and 19 decide what replaces it.

1. **"Source Breakdown" becomes "Framing Details".** The data model has one source per article and no per-publisher bias ratings, so "12 sources" and labels such as "CNN: Left" would be invented. The new card sits in the same place, in the same row style, and shows sentiment (label and score), framing notes, and loaded terms. All three are required by section 19 and missing from the mockup.
2. **Source counts and method text are rewritten.**
   - "Based on 12 balanced sources" becomes the confidence value.
   - "12 sources" under the distribution bar becomes "AI-estimated · N% confidence".
   - The method paragraph becomes "Estimated by AI from the text of this article only. It is not objective truth."
3. **Author, photo caption, and photo credit are dropped.** They are not stored. The byline shows the source name, published date, and a read time calculated from the article text.
4. **Related articles are capped at 5** (section 20), not the mockup's 6. They are other sample stories, so the links work and the thumbnails differ from the mockup.
5. **Sample body text omits the mockup's direct quotes.** They put invented words in real people's mouths and would read as real news if deployed. The sample keeps the topic and length.

### Other assumptions

6. Save, Share, "...", info icons, "How We Analyze Bias", "Provide Feedback", and the newsletter field and button are visual only. Nothing is submitted or stored.
7. The details page has no topic bar, and Home is not underlined, as in the mockup. Header and footer keep their current sizes so both pages match.
8. The page is public. Clerk is a separate task.
9. Sample data stays in a typed module and is replaced by Supabase queries later. Story 1 has a full sample analysis; stories 2 to 12 share obvious placeholder text.
10. The hero photo is cropped from the mockup (about 528x281, so slightly soft on large screens). The existing `story-01.jpg` is too small.
11. The AI summary is the single `summary` field, split on line breaks into bullets.
12. Story 1 keeps the home page's sample source and date, not the mockup's author and May 31 date.

## Files likely to change

| File | Change |
| --- | --- |
| `app/news/[id]/page.tsx` | New: page, `generateStaticParams`, metadata |
| `app/news/[id]/not-found.tsx` | New: unknown article |
| `components/news/article-heading.tsx` | New: category line, title, byline, actions |
| `components/news/bias-distribution.tsx` | New: card under the image |
| `components/news/side-card.tsx` | New: shared sidebar card shell and breakdown rows |
| `components/news/bias-analysis-card.tsx` | New |
| `components/news/ai-summary-card.tsx` | New |
| `components/news/framing-details-card.tsx` | New |
| `components/news/related-articles.tsx` | New |
| `components/news/newsletter-banner.tsx` | New |
| `components/layout/site-header.tsx` | Props for the topic bar and the active nav item |
| `components/news/news-card.tsx` | Remove `prefetch={false}`, use shared formatting |
| `app/page.tsx` | Pass the new header props if needed |
| `lib/news/types.ts`, `lib/news/format.ts` | New: detail type; date, label, and read-time helpers |
| `lib/sample/article-details.ts` | New: typed sample details |
| `public/sample/story-01-hero.jpg` | New: cropped hero photo |

## Visual interpretation

A calm two-column reading page. The article leads on the left; analysis sits in flat bordered cards on the right. Color appears only in framing values and bars.

The line above the title ("Politics · United States") has no matching field, so it shows "Source · AI-estimated framing label".

## Layout

The mockup (863px wide) is read as a 1408px desktop screen scaled by about 1.63, which gives the same 1280px content width as the home page.

- **Grid:** article column about 852px, 48px gap, sidebar 380px. About 48px above the category line.
- **Heading:** category line, title (max about 720px, two lines), byline on the left with Save, Share, and "..." on the right.
- **Hero:** full column width, 528:281 ratio, 8px radius.
- **Distribution card:** 1px border, 8px radius, 24px padding: heading with info icon, full-width bar ("Left 20%", "Center 31%", "Right 49%"), then the confidence line.
- **Body:** paragraphs spaced 24px, full column width.
- **Sidebar:** three cards, 24px apart, 24px padding.
  - *Bias Analysis:* "Overall Bias", large value in the framing color (no percentage for Mixed or Unclear), confidence, three rows with right-aligned proportional bars, method text, full-width outline button.
  - *AI Summary:* generated date and read time, bulleted summary, disclaimer, small outline button.
  - *Framing Details:* sentiment row, framing notes, loaded terms as small tags.
- **Related articles:** below the body in the left column, above a rule. Two columns of rows: thumbnail about 118x99, then source, title, date, and read time. The whole row is a link.
- **Newsletter:** full-width bordered box about 122px high. Text on the left; email field (about 332px) and dark Subscribe button (about 192px) on the right.
- **Footer:** existing `SiteFooter`.

## Typography (Inter)

| Element | Size / weight |
| --- | --- |
| Title | 36px / 700, line height 1.3 |
| Overall bias value | 30px / 700 |
| Sidebar headings | 22px / 700 |
| Body | 18px / 400, line height 1.55 |
| Related heading, newsletter heading | 18 to 20px / 700 |
| Related titles | 16px / 700 |
| Sidebar text, byline | 14px |
| Meta, captions | 13px |

## Spacing and colors

4px base scale. Use the existing tokens in `app/globals.css`: `surface` for the page and cards, `border` for rules, `bias-left`, `bias-center`, and `bias-right` for framing, `primary` for the Subscribe button, `muted-foreground` for secondary text. No new hex values.

## Implementation requirements

- Server Components only. No `"use client"`.
- `generateStaticParams` returns the sample ids; unknown ids call `notFound()`.
- Set the page title from the article title.
- Components take typed props and contain no data access. Field names follow the `articles` and `article_analyses` columns.
- Reuse `Container`, `Button`, `BiasMeter`, `SiteHeader`, and `SiteFooter`.
- Hide the related section when there are no related articles.
- Show confidence only when present.
- Format dates in a fixed time zone (UTC).
- Semantic `main`, `article`, `aside`, and `section`; one `h1`; labelled icon buttons and email field; visible focus states.

## Responsiveness

- From 1024px: two columns.
- Below 1024px: one column in the order article, sidebar cards, related articles.
- Below 640px: related rows use one column, newsletter controls stack, byline actions wrap, title is 28px, body is 16px.
- No horizontal page scroll at 360px.

## Security requirements

- No secrets, environment variables, or external requests from the browser.
- Article text and summary render as plain text, never with `dangerouslySetInnerHTML`.
- The newsletter field sends nothing.

## Pixel-perfect expectations

At 1408px wide, column positions, image size, card order, and type sizes should match the mockup within a few pixels. Known differences: decisions 1 to 5, the header height (decision 7), and the sample source and date.

## Acceptance criteria

- [ ] `/news/sample-01` shows every mockup section in order, with the replacements above.
- [ ] The page shows summary, sentiment, left / center / right, confidence, framing notes, loaded terms, and disclaimer.
- [ ] Framing is labelled "AI-estimated".
- [ ] All 12 home cards open a details page; `/news/unknown` shows the not-found page.
- [ ] Layout works at 360px, 768px, 1024px, and 1408px.
- [ ] The home page looks unchanged.
- [ ] Typecheck, lint, and build pass with no new warnings.

## Checks to run

```bash
npm run typecheck
npm run lint
npm run build
```

Also take a headless browser screenshot at 1408px and compare it with the mockup.

## Manual test steps after implementation

1. `npm run dev`
2. Open `http://localhost:3000`, click the first card, and compare the page with the mockup at about 1408px wide.
3. Click a related article and confirm it opens.
4. Tab through the page and check focus states.
5. Resize to 360px, 768px, and 1024px and check that nothing scrolls sideways.
6. Open `http://localhost:3000/news/unknown` and confirm the not-found page.
