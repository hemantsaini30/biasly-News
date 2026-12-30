# Prompt: Home page pagination (9 articles per page)

## Goal

Show 9 articles per page on the home page, with `Previous 1 2 3 … Next` controls under the grid.

Not in scope: card design, topic filtering, infinite scroll, schema or pipeline changes.

## Skills read

- `AGENTS.md` (sections 5, 7, 19, 21, 22)
- `.agents/skills/supabase/SKILL.md` (no schema change)
- Next.js 16.5.3 docs: `page.md` (`searchParams`), `caching.md`

## Existing code inspected

- `app/page.tsx`: `NewsFeed` sits inside `Suspense` and `LoadErrorBoundary`.
- `lib/supabase/queries/articles.ts`: `getHomeArticles()` returns the newest 30, so older articles cannot be reached.
- `components/news/news-grid.tsx`: 3-column grid, 6-card skeleton.
- `components/ui/button.tsx` (`buttonVariants`), `app/globals.css` tokens.

## Decisions and assumptions

1. The page is in the URL: `/` is page 1, then `/?page=2`. Pages can be refreshed, shared and reached with the back button.
2. All analyzed articles are reachable; the 30-article cap goes away. Newest first, as now.
3. A missing or invalid `page` shows page 1. A number past the end shows the last page.
4. No controls when there is only one page.

## Files likely to change

| File | Change |
| --- | --- |
| `app/page.tsx` | Read `searchParams`, render the controls |
| `lib/supabase/queries/articles.ts` | `getHomeArticles(page)` returns `{ articles, page, totalPages }` |
| `components/news/pagination.tsx` (new) | Server component built from `next/link` |
| `lib/news/pagination.ts` (new) | Parse the page number, pick which numbers to show |
| `components/news/news-grid.tsx` | Skeleton shows 9 cards |

## Implementation requirements

- Page size 9, defined once.
- Count analyzed articles first (head request, same joins), clamp the page, then fetch that range. Ordering stays `published_at` descending, then `id`.
- `searchParams` is read inside the `Suspense` boundary, so the header and heading stay prerendered.
- Plain links: no client component.
- Choosing a page scrolls to the top (`Link` default).

## Visual interpretation

A quiet newspaper-style pager that matches the outlined buttons already in the header.

- **Layout:** centred row, 40px above it, 8px gaps: Previous, page numbers, Next.
- **Numbers:** first, last, current and its neighbours; `…` for gaps (for example `1 … 4 5 6 … 12`).
- **Size:** 36px high; number buttons at least 36px wide; 8px radius.
- **Typography:** existing `text-body-sm`, semibold.
- **Colors (tokens only):** current page `primary` fill with `primary-foreground` text; others outlined, `secondary` on hover; disabled Previous / Next use the disabled tokens.
- **Responsive:** wraps if needed; below 640px Previous and Next show only chevrons. No sideways scroll at 360px.
- **Pixel-perfect:** no mockup was given, so it follows the existing design tokens.

## Security requirements

Treat `page` as untrusted: accept only a positive safe integer. The query stays server-only.

## Acceptance criteria

- At most 9 cards per page; no article appears on two pages.
- The current page is marked with `aria-current="page"`; the row is a labelled `nav`.
- Previous is disabled on page 1 and Next on the last page.
- `?page=abc`, `?page=0` and `?page=999` do not error.
- `typecheck`, `lint` and `build` pass.

## Checks to run

`npm run typecheck`, `npm run lint`, `npm run build`, then request `/`, `/?page=2`, `?page=999` and `?page=abc` from the dev server.

## Manual test steps expected after implementation

1. `npm run dev` and open `http://localhost:3000`: 9 cards and the pager.
2. Click 2, Next and Previous; use the browser back button.
3. Try `/?page=999` and `/?page=abc`.
4. Check at 360px width.
