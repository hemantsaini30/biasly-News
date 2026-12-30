# Prompt: Automatic pipeline with Vercel Cron (daily, Hobby plan)

## Goal

Run the existing pipeline automatically: Vercel Cron calls `GET /api/cron/pipeline`, which scrapes the active sources (native `fetch`, ScrapingAnt fallback) and then analyzes and embeds every pending article with Gemini. No Oxylabs.

Not in scope: GitHub Actions or any other external scheduler, schema changes, UI changes, status routes, run locks.

## Skills read

- `AGENTS.md` (sections 9, 14, 15, 17, 18, 19, 21, 22)
- `.agents/skills/supabase/SKILL.md`. Changelog checked; the listed breaking changes do not affect this task (no SQL, extension or client change).
- Next.js 16.5.3 docs: `maxDuration`, `route.md`, `migrating-to-cache-components.md` (GET route handlers)
- Vercel docs: cron jobs, usage and pricing, function duration

## Existing code inspected

- `lib/pipeline/scrape.ts`: `runScrape()` has no time limit.
- `lib/pipeline/analyze.ts`: `runAnalysis()` has its own limits (stops starting at 240 s, aborts at 285 s), counted from its own start.
- `lib/pipeline/logger.ts`, `types.ts`: scopes are `scrape` and `analyze`.
- `lib/scraping/fetch-page.ts`: 13 ScrapingAnt credits per run.
- `lib/api/admin-auth.ts`, `app/api/scrape/route.ts`: auth and route patterns.
- `proxy.ts`: Clerk runs on `/api` but protects nothing there.
- `next.config.ts`: `cacheComponents` is on.
- No `vercel.json` yet.

## Decisions and assumptions

1. **Daily, not hourly** (chosen by the user). Vercel Hobby rejects more frequent schedules at deploy time. Schedule `0 6 * * *`; Hobby may fire at any time within that UTC hour.
2. **`CRON_SECRET` must be created by hand** in Vercel's environment variables. Vercel then sends it as `Authorization: Bearer <secret>`. `AGENTS.md` wrongly says it is injected automatically; correct it.
3. **One 300 s function for both steps** (the Hobby maximum), so the steps share one time budget: scraping starts no new work after 150 s, leaving the rest for analysis.
4. **Time is shared fairly between sources:** each gets an equal share of the scraping time still left, so the last sources are not starved every day.
5. **Defaults unchanged:** all active sources, up to 5 new articles each, so at most that many per day. Unfinished analysis is picked up by the next run.
6. **No lock.** Runs are a day apart, and unique constraints already block duplicate articles and analyses if Vercel delivers a run twice.

## Files likely to change

| File | Change |
| --- | --- |
| `vercel.json` (new) | One cron entry |
| `app/api/cron/pipeline/route.ts` (new) | Thin `GET` handler |
| `lib/api/cron-auth.ts` (new) | `CRON_SECRET` check |
| `lib/pipeline/cron.ts` (new) | Runs the two steps and builds the summary |
| `lib/pipeline/scrape.ts` | Optional time limit |
| `lib/pipeline/analyze.ts` | Optional start time for its limits |
| `lib/pipeline/types.ts`, `logger.ts` | Cron summary type, `cron` scope |
| `AGENTS.md`, `README.md`, `.env.example` | Daily schedule, `CRON_SECRET` setup |

## Implementation requirements

### Route

- `GET` only, `export const maxDuration = 300`.
- `await connection()` first, so Cache Components never prerenders it.
- 401 when not authorized. Otherwise 200 with `{ status, scrape, analysis, durationMs }`; 500 when both steps failed.
- A step that threw appears as `{ "error": "<safe message>" }`; details go to the server log only.

### Pipeline

- Reuse `runScrape()` and `runAnalysis()`; duplicate none of their logic.
- Each step has its own `try/catch`. Analysis runs even when scraping fails.
- `runScrape` takes an optional `timeBudgetMs`. When a source's share is spent, start no more detail pages for it; record that in the console log. Manual `POST /api/scrape` passes none and behaves as before.
- `runAnalysis` takes an optional `startedAt` so its 240 s and 285 s limits count from the start of the cron request.
- A request already in flight may run past the scraping budget; the analysis limits still hold.
- Log to console and `logs`: `cron.started`, `cron.completed` or `cron.failed`, with the final summary.

## Security requirements

- Compare the bearer token in constant time.
- Fail closed: outside `NODE_ENV === "development"`, a missing `CRON_SECRET` rejects every request.
- Development skips the check.
- Do not accept `BIASLY_ADMIN_SECRET` here, and no secret in the query string.
- All new modules are server-only. No secret or raw error in responses or logs.
- Do not add `CRON_SECRET` to `.env.local`.

## Acceptance criteria

- `vercel.json` has one daily cron for `/api/cron/pipeline`.
- In development, a plain `GET` runs both steps and returns both summaries.
- In a production build, no header or a wrong one gives 401.
- A scraping failure still leads to analysis.
- `POST /api/scrape` and `POST /api/analyze` behave as before.
- `typecheck`, `lint` and `build` pass.

## Checks to run

`npm run typecheck`, `npm run lint`, `npm run build`, then the 401 checks against `npm run start`.

## Manual test steps expected after implementation

1. `npm run dev`, then `curl http://localhost:3000/api/cron/pipeline` and watch the dev server terminal. This scrapes and calls Gemini for real.
2. `npm run build && npm run start`, then `curl -i http://localhost:3000/api/cron/pipeline` expects 401.
3. In Vercel, set the Supabase, Clerk, `GOOGLE_AI_API_KEY`, `SCRAPINGANT_API_KEY`, `BIASLY_ADMIN_SECRET` and `CRON_SECRET` (16+ random characters) variables, deploy to production, then use Settings → Cron Jobs → Run and read the function logs.
