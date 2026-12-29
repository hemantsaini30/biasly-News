# Prompt: Clerk authentication

## Goal

Add Clerk authentication to biasly: sign-in and sign-up pages, a Login button and user menu in the header, and article pages (`/news/[id]`) that require sign-in. The home feed stays public.

## Skills read

- `AGENTS.md`
- `.agents/skills/clerk/SKILL.md`
- `.agents/skills/clerk-setup/SKILL.md`
- `.agents/skills/clerk-nextjs-patterns/SKILL.md`, with `references/middleware-strategies.md`, `server-vs-client.md`, `api-routes.md`
- Next.js docs: `app/guides/authentication-with-cache-components.md`, `app/api-reference/file-conventions/proxy.md`, `messages/instant-shell-url-data.md`

## Existing code inspected

- `package.json`: Next 16.5.3, React 19.3.1, no Clerk package.
- `next.config.ts`: `cacheComponents` and `partialPrefetching` are on.
- `app/layout.tsx`, `app/page.tsx`, `app/news/[id]/page.tsx`, `not-found.tsx`.
- `components/layout/site-header.tsx` (static Login button), `top-bar.tsx`, `components/ui/button.tsx`, `components/news/news-card.tsx`.
- `app/globals.css`, `components.json`, `.gitignore`, `README.md`.
- `.env.local` (names only): both Clerk keys are set. The four route variables are not. There is no `.env.example`.
- No `proxy.ts` or `middleware.ts`.

## Decisions and assumptions

1. **Protected: `/news/[id]` only** (owner's choice). `/`, `/sign-in`, `/sign-up`, `/design-system` stay public.
2. **Keys already exist**, so do not run `clerk init`; it could replace them. Install and wire up by hand.
3. **SDK:** `@clerk/nextjs` v7 (latest 7.15.3; supports the installed Next and React).
4. **Route protection** is `await auth.protect()` in the page. `proxy.ts` stays a bare `clerkMiddleware()`, without `createRouteMatcher` (deprecated).
5. **Dedicated pages**, not modals, matching the route variables in `AGENTS.md`.
6. **Theme:** style Clerk through `appearance.variables` with the existing tokens. Skip the `@clerk/ui` shadcn theme: it reads shadcn variable names (`--primary`, `--card`) that this project does not define.
7. **Replaces `prompts/news-details-instant-navigation-fix.md`**, which was never run. The new `loading.tsx` puts the `params` read behind `<Suspense>`, so that error is fixed by the same change.
8. **Status codes:** a signed-out request for an article may return 200 with a client-side redirect instead of 307, and an unknown article may return 200 instead of 404. Both follow from streaming.
9. Article titles stay in page metadata. They are already public on the home cards.
10. Sign-in methods (email, Google, and so on) are whatever the Clerk Dashboard has enabled.

## Files likely to change

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Add `@clerk/nextjs` |
| `proxy.ts` | New: `clerkMiddleware()` and the standard matcher |
| `app/layout.tsx` | `ClerkProvider` inside `<body>`, with appearance variables |
| `app/sign-in/[[...sign-in]]/page.tsx` | New |
| `app/sign-up/[[...sign-up]]/page.tsx` | New |
| `components/layout/site-header.tsx` | Login button when signed out, `UserButton` when signed in |
| `app/news/[id]/page.tsx` | `await auth.protect()` first |
| `app/news/[id]/loading.tsx` | New: skeleton with header and footer |
| `.env.local` | Append the four route variables without reading or changing existing lines |
| `.env.example` | New: every variable in `AGENTS.md`, secrets blank, no `CRON_SECRET` |
| `README.md` | Replace "No API keys or environment variables are needed yet" with setup steps |

## Visual interpretation

The site looks as it does now. Only the header's right side depends on the session. Sign-in and sign-up are quiet, centered forms inside the normal site chrome.

## Layout

- Header: same position and order. Signed out: Subscribe, Login. Signed in: Subscribe, avatar.
- While the session loads, an empty placeholder the size of the Login button holds the space.
- Auth pages: header (no topic bar), Clerk form centered in the main area, footer.
- Loading skeleton: the details page grid (article column plus 380px sidebar from 1024px, one column below) with blocks for title, byline, 528:281 image, text, and two sidebar cards.

## Typography, spacing, colors

- Inter for Clerk forms too.
- Login keeps the current outline style and size: 40px high, 48px and 128px wide from 1024px.
- Avatar 40px.
- Auth page vertical padding 48px; 4px spacing scale.
- Clerk primary `--color-primary`, text `--color-foreground`, muted `--color-muted-foreground`, background white, radius 8px.
- Skeleton uses `secondary` and `border` only.

## Responsiveness

No horizontal scroll at 360px on any page, including the auth forms. Existing breakpoints are unchanged.

## Pixel-perfect expectations

Home and article pages match the current design apart from the avatar replacing Login. No header layout shift when the session resolves.

## Implementation requirements

- Server Components by default. No new client components unless Clerk requires one.
- Wrap the header's `<Show>` blocks in one `<Suspense>`. Wrap `<SignIn />` and `<SignUp />` in `<Suspense>`.
- Give `SignInButton` a native `<button>` child styled with `buttonVariants`.
- `ClerkProvider` and static layout stay outside `<Suspense>` so they prerender.
- In the article page, `auth.protect()` runs before any article data is read.
- Keep `generateStaticParams` and `generateMetadata` unless dev or build reports a problem with them.
- Check the appearance variable names against the installed package types.

## Security requirements

- `CLERK_SECRET_KEY` stays server-only. No key values are printed or committed.
- A signed-out request for an article must not contain the article body or analysis.
- UI hiding is not protection; the server check is.
- Clerk does not protect future action routes: they use `x-biasly-admin-secret`, and the cron route uses `CRON_SECRET`. The bare middleware blocks neither.

## Acceptance criteria

- [ ] `/` loads signed out, with a Login button.
- [ ] Opening `/news/sample-01` signed out ends on `/sign-in`, and after signing in returns to the article.
- [ ] The signed-out response for `/news/sample-01` contains no article body text.
- [ ] `/sign-in` and `/sign-up` render Clerk forms and link to each other.
- [ ] Signed in, the header shows the avatar, and sign out brings back Login.
- [ ] `next dev` shows no instant-navigation or Suspense errors.
- [ ] Typecheck, lint, and build pass with no new warnings.

## Checks to run

```bash
npm run typecheck
npm run lint
npm run build
```

Then check signed-out behavior against the dev server (reuse a running one; do not stop it). Signed-in checks are manual: do not create users in the Clerk application without asking.

## Manual test steps after implementation

1. Restart `npm run dev` so the new variables load.
2. Open `http://localhost:3000`. The feed shows, with a Login button.
3. Click a card. You should land on `/sign-in`.
4. Choose Sign up, create an account, and finish verification. You should return to the article.
5. Check the avatar in the header, then open another article.
6. Sign out from the avatar menu. Login returns, and article pages ask for sign-in again.
7. Repeat steps 2 and 3 at a 360px-wide window.
