# Prompt: fix the instant navigation error on the news details page

## Goal

Remove the `next dev` error on `/news/[id]`: "`params` or `searchParams` accessed outside of `<Suspense>` may prevent the navigation from being instant."

## Skills read

- `AGENTS.md`
- None of the four approved skills apply.
- Next.js docs: `messages/instant-shell-url-data.md`.

## Existing code inspected

- `app/news/[id]/page.tsx`: the page component awaits `params` at the top, with no `<Suspense>`.
- `app/news/[id]/not-found.tsx`.
- `next.config.ts`: `cacheComponents` and `partialPrefetching` are on.

## Cause

With Partial Prefetching, Next.js prefetches one shared shell for every `/news/<id>` link. Reading `params` above a `<Suspense>` boundary ties that shell to one article. `generateStaticParams` does not avoid this. `next build` passed without reporting it.

## Decisions and assumptions

### For the owner to confirm

1. **Stream the article behind `<Suspense>`**, as the Next.js guide recommends. The alternative, `export const instant = false`, is one line but gives up instant navigation.
2. **Unknown articles may return status 200 instead of 404**, because `notFound()` would run after streaming starts. The not-found page and its `noindex` tag still apply.

### Other assumptions

3. Header, newsletter banner, and footer stay outside the boundary, so they appear at once.
4. A skeleton in the page's two-column shape fills the boundary. It may flash briefly after clicking a card.

## Files likely to change

| File | Change |
| --- | --- |
| `app/news/[id]/page.tsx` | Read `params` inside `<Suspense>` |
| `components/news/article-skeleton.tsx` | New: loading placeholder |

## Visual interpretation

The loaded page looks exactly as it does now. While loading, flat grey blocks stand where the title, hero image, text, and sidebar cards will appear.

## Layout, typography, spacing, colors

- Same grid as the page: article column and 380px sidebar from 1024px, one column below.
- Blocks for the category line, two title lines, byline, a 528:281 hero, a few text lines, and two sidebar cards.
- No text. Existing tokens only (`secondary`, `border`), 4px spacing scale, 8px radius.

## Responsiveness

Follows the page breakpoints, with no horizontal scroll at 360px.

## Pixel-perfect expectations

No visual change to the loaded page. The skeleton's hero and columns line up with the loaded ones, to limit layout shift.

## Implementation requirements

- The page component does not await `params`. It passes the value to an async child inside `<Suspense>`.
- Server Components only.
- Keep `generateStaticParams` and `generateMetadata`. If `next dev` reports the metadata too, fix it in the same way the matching Next.js guide describes.
- Mark the skeleton as a loading status for screen readers.

## Security requirements

No new data access, secrets, or browser requests.

## Acceptance criteria

- [ ] `next dev` shows no error on a direct load of `/news/sample-01` or after clicking a home card.
- [ ] The loaded page matches the current one at 360px, 1024px, and 1408px.
- [ ] All 12 articles open; `/news/unknown` shows the not-found page.
- [ ] Typecheck, lint, and build pass with no new warnings.

## Checks to run

```bash
npm run typecheck
npm run lint
npm run build
```

Also check the `next dev` terminal and browser console in a headless browser, for both a direct load and a client-side navigation. Use the dev server that is already running; do not stop it.

## Manual test steps after implementation

1. `npm run dev`
2. Open `http://localhost:3000` and click the first card. No error overlay should appear.
3. Reload the details page. No error overlay should appear.
4. Open `http://localhost:3000/news/unknown` and confirm the not-found page.
