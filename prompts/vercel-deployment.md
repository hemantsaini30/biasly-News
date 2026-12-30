# Vercel deployment

## Goal

Deploy biasly (`main`, repo `hemantsaini30/biasly-News`) to Vercel production, with server environment variables set and the daily cron active.

## Skills read

None needed up front. Use `clerk` or `supabase` only if the deployed app fails in their area.

## Existing code inspected

- `package.json`, `next.config.ts`, `vercel.json`, `.gitignore`, `.env.example`
- `lib/api/cron-auth.ts`, the `maxDuration` settings in the three API routes
- `.env.local` variable names only

## Current state

- `typecheck`, `lint` (one warning, inside `.agents/`) and `build` pass.
- `main` matches `origin/main`.
- The Vercel CLI is not installed, so it runs through `npx vercel`.
- Clerk keys are development keys (`pk_test_`, `sk_test_`).

## Decisions and assumptions

- Vercel Hobby plan, project name `biasly-news`, default `*.vercel.app` domain.
- Keep the Clerk development keys. Clerk production keys need a custom domain. Development instances show a development notice and have user limits.
- Same Supabase project for local and production.
- The user signs in to Vercel themselves (`npx vercel login`).

## Files likely to change

No application code. `.vercel/` is created locally and is already ignored by Git.

## Implementation requirements

1. Start `npx vercel login` and have the user approve it in the browser.
2. Link the folder: `npx vercel link --yes --project biasly-news`.
3. Add these to the Production environment from `.env.local`, piping values through stdin with surrounding quotes stripped, never printing them:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
   - `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
   - `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `SCRAPINGANT_API_KEY`, `GOOGLE_AI_API_KEY`, `BIASLY_ADMIN_SECRET`
4. Generate a random `CRON_SECRET` and add it to Vercel only.
5. Deploy: `npx vercel deploy --prod`.
6. Connect the GitHub repo (`npx vercel git connect`) so pushes to `main` deploy automatically. If the Vercel GitHub app is missing, tell the user how to install it.
7. If the deployment fails, read the build or runtime logs and report before changing code.

## Security requirements

- No secret values in terminal output, Git, or chat.
- `.env.local` must not be uploaded as a file.
- Do not run a scrape or analysis against production without asking.

## Acceptance criteria

- The production URL loads the home page with article cards.
- A news details page and the sign-in page load.
- `GET /api/cron/pipeline` without the secret returns `401`.
- The cron job `0 6 * * *` appears in the Vercel project.

## Checks to run

`npm run typecheck`, `npm run lint`, `npm run build` (already passing), plus HTTP checks on the production URL.

## Manual test steps after implementation

1. Open the production URL, open an article, then sign up and sign in.
2. `curl -i https://<domain>/api/cron/pipeline` returns `401`.
3. `curl -X POST https://<domain>/api/scrape -H "x-biasly-admin-secret: <secret>" -H "Content-Type: application/json" -d '{}'`
4. `curl -X POST https://<domain>/api/analyze -H "x-biasly-admin-secret: <secret>" -H "Content-Type: application/json" -d '{}'`
5. Watch Vercel project → Logs, and check Settings → Cron Jobs.
