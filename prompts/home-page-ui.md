# Prompt: biasly home page UI

## Goal

Build the home page (`/`) from the attached mockup: top bar, main navigation, topic chip row, "Top News" grid of 12 cards, and footer.

UI only. No database, auth, scraping, scheduler, or AI work.

## Skills read

- `AGENTS.md`
- None of the four approved skills apply (no auth, database, scraping, or AI work).
- Next.js docs: `messages/blocking-prerender-current-time.md`, `app/api-reference/components/image.md`. Read `app/api-reference/directives/use-cache.md` before writing the date component.

## Existing code inspected

- `app/page.tsx`: placeholder `<h1>My Page</h1>`.
- `app/layout.tsx`: Poppins, metadata.
- `app/globals.css`: design tokens in `@theme`.
- `components/`: `Logo`, `Button`, `Chip`, `Container`, `BiasMeter`, `ArticleCard` (horizontal layout).
- `prompts/design-system.md`, `app/design-system/page.tsx`, `next.config.ts` (`cacheComponents` on).

## Decisions and assumptions

### For the owner to confirm

1. **Card text follows AGENTS.md section 19, in the mockup's shape.** The mockup shows category, region, and "N sources". The data model has none of these, and it lacks the required sentiment and "AI-estimated" labels.
   - Meta line: **Source · Published date** (replaces "Politics · United States").
   - Bottom line: **Positive · AI-estimated: Center · 82% confidence** (replaces "12 sources").
2. **The mockup wins over the earlier design system.** It uses a grotesque font, a warm off-white page, and a darker red and navy. Global tokens change to match: Poppins becomes Inter, and `/design-system` changes with it.
3. **Sample data.** Supabase is not set up, so the 12 cards come from a typed, clearly marked sample module with fictional source names. It is replaced by Supabase queries later and must not be deployed as real news.
4. **Sample photos are cropped from the mockup** into `public/sample/`, with the baked-in info icon painted out. They are low resolution and will look soft on high-density screens. Real articles bring their own images.

### Other assumptions

5. Header, chip, and footer items with no destination (theme switch, location, edition, menu, For You, Local, Blindspot, Subscribe, Login, chips, footer links, social icons) are visual only. Login is wired up with Clerk later.
6. Cards link to `/news/<id>`. That page is a separate task, so the links return 404 for now.
7. The date in the top bar is today's date, cached for an hour. The footer year is fixed at 2026.
8. Light theme only.

## Files likely to change

| File | Change |
| --- | --- |
| `app/page.tsx` | Home page |
| `app/layout.tsx` | Inter |
| `app/globals.css` | Updated and new color tokens |
| `lib/utils.ts` | Only if new type tokens are added |
| `components/layout/top-bar.tsx` | New |
| `components/layout/site-header.tsx` | New: menu, logo, nav, buttons |
| `components/layout/topic-bar.tsx` | New: scrollable chips with arrows (small Client Component) |
| `components/layout/site-footer.tsx` | New, with inline social SVGs (lucide has no brand icons) |
| `components/news/news-card.tsx` | New: vertical card |
| `components/news/bias-meter.tsx` | Option for the mockup's labels ("L 20%") and segment gaps |
| `lib/sample/home-articles.ts` | New: typed sample data |
| `public/sample/*.jpg` | New: 12 cropped photos |
| `app/design-system/page.tsx` | Font name and color labels |

## Visual interpretation

A quiet newspaper-like page: warm off-white everywhere, a near-black top bar and footer, thin grey rules, flat bordered cards, and color only in the framing bar.

## Layout

The mockup (1024px wide) is read as a 1408px desktop screen scaled by 1.375. All sizes below are at that scale.

- **Container:** max 1280px content, 24px minimum side margin.
- **Top bar:** 40px, dark. Left: Browser Extension, divider, Theme: **Light** Dark Auto. Right: date, divider, Set Location, globe, International Edition, chevron.
- **Main nav:** 80px, bottom rule. Menu icon, logo, Home (underlined, active), For You (red dot), Local, Blindspot. Right: Subscribe (filled) and Login (outlined), about 140x48px and 130x48px.
- **Topic bar:** 62px, bottom rule. Chips about 28px high, 12px apart, horizontal scroll with arrow buttons: World Cup, IPL, Social Media, Business & Markets, Health & Medicine, Soccer, Artificial Intelligence, Arsenal FC, Extreme Weather and Disasters.
- **Main:** "Top News" about 40px below the topic bar, 40px above the grid. Three columns, 28px gaps, equal card heights per row.
- **Card:** 1px border, 8px radius. Image 295:165 ratio, full width, info icon in a dark circle top right. Body padding 16px: meta, title, framing bar, bottom line. Bar and bottom line are pinned to the card bottom.
- **Footer:** dark. Logo with "Balanced news coverage powered by AI.", then Company (About, Careers, Press, Contact), Help (Help Center, Guides, Privacy Policy, Terms of Service), Connect (X, LinkedIn, Instagram, YouTube). A rule, then "© 2026 Biasly News. All rights reserved."

## Typography (Inter)

| Element | Size / weight |
| --- | --- |
| "Top News" | 28px / 700 |
| Card title | 20px / 700, line height 1.25 |
| Nav links | 15px / 500 |
| Buttons | 14px / 600 |
| Card meta and bottom line | 13px (source in 600) |
| Chips, top bar | 12px |
| Bar labels | 12px / 600 |
| Footer | 13px, headings 600 |

## Colors (sampled from the mockup)

| Use | Value |
| --- | --- |
| Page and card | `#EEEFE9` |
| Top bar, footer, primary button | `#242423` |
| Chip | `#D6D7D2` |
| Card border | `#C4C5C0` |
| Left | `#881E1C` |
| Center | `#FEFEFE` |
| Right | `#09347E` |
| Text | `#0D0D0F` |

## Implementation requirements

- Server Components by default. Only the topic bar arrows need `"use client"`.
- Tokens live in `app/globals.css`. No hex values in components.
- The date is read inside a `"use cache"` component with `cacheLife("hours")`, so `cacheComponents` does not fail the prerender.
- Reuse `Logo`, `Button`, `Chip`, `Container`, and `BiasMeter`, extending them where needed.
- Sample data uses the same field names and types the database will provide. Framing percentages total 100.
- `next/image` with `sizes`; load the first row eagerly.
- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1`, labelled icon buttons, visible focus states.
- Confidence is omitted from a card when it is missing.

## Responsiveness

- Grid: 1 column below 640px, 2 from 640px, 3 from 1024px.
- Below 1024px the nav links move to their own scrollable row, and the top bar keeps only the date and edition.
- Below 640px Subscribe is hidden, and footer columns stack two across.
- No horizontal page scroll at 360px.

## Security requirements

No secrets, environment variables, or external requests from the browser.

## Pixel-perfect expectations

At 1408px wide, a screenshot scaled to 1024px should line up with the mockup: section heights, column positions, and type sizes within a few pixels. Known differences: decisions 1 and 4, and one image ratio for all rows (the mockup's rows vary).

## Acceptance criteria

- [ ] All mockup sections are present and in order.
- [ ] Each card shows image, source, date, title, sentiment, AI-estimated framing label, left / center / right, and confidence.
- [ ] Layout works at 360px, 768px, 1024px, and 1408px.
- [ ] `/design-system` still renders.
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
2. Open `http://localhost:3000` at about 1408px wide and compare with the mockup.
3. Click the topic bar arrows and tab through the page to check focus states.
4. Resize to 360px, 768px, and 1024px and check that nothing scrolls sideways.
5. Open `http://localhost:3000/design-system` and confirm it still renders.
