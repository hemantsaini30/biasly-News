# News details: Read more for the article body

## Goal

Shorten the news details page: show the start of the article, and the rest when the reader clicks "Read more".

## Skills read

None of the approved skills apply. Read the server and client components guide in `node_modules/next/dist/docs/` before coding.

## Existing code inspected

`app/news/[id]/page.tsx`, `components/news/article-skeleton.tsx`, `components/news/related-articles.tsx`, `components/ui/button`

## Decisions and assumptions

- Collapsed body height: about 20rem on small screens and 30rem from 1024px up, so the left column roughly balances the analysis sidebar.
- Articles of about 1,800 characters or fewer are shown in full, with no button.
- The button toggles between "Read more" and "Show less".

## Files likely to change

- `components/news/article-body.tsx` (new, client component)
- `app/news/[id]/page.tsx`

## Implementation requirements

- `ArticleBody` receives the paragraphs as children rendered by the server; the client part holds only the open or closed state.
- The full text stays in the page and is only clipped visually.
- "Show less" brings the top of the article body back into view, so the reader is not left far down the page.
- Related Stories stays directly below the button.

## UI

- Keep the current body typography and paragraph spacing.
- Collapsed text fades into the page background over the last 6rem.
- Button: existing button styles, outline variant, 44px tall, centered below the text, with a chevron that points down or up.
- Same colors and spacing tokens as the rest of the page. Works at 390px, 1100px and 1440px.

## Security requirements

No data access or secrets in the client component. `auth.protect()` stays as it is.

## Acceptance criteria

- A long article opens collapsed; "Read more" shows all of it and "Show less" collapses it.
- A short article has no button and no fade.
- The button works by keyboard and exposes `aria-expanded` and `aria-controls`.

## Checks to run

`npm run typecheck`, `npm run lint`, `npm run build`

## Manual test steps

1. `npm run dev`, sign in, open a long article.
2. Click "Read more", then "Show less".
3. Open a short article and confirm there is no button.
4. Repeat at phone width.
