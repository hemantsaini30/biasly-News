# Prompt: Replace Oxylabs with native fetch and a ScrapingAnt fallback

## Goal

Remove Oxylabs from the project. Fetch homepage and article HTML with Node.js native `fetch`, and fall back to ScrapingAnt only when a site blocks the native request. `POST /api/scrape` keeps the same request, extraction, validation and storage rules.

Not in scope: Vercel Cron, AI analysis, pgvector, UI, parser changes.

## Skills read

- `AGENTS.md`
- `.agents/skills/supabase/SKILL.md` (the schema change below)
- ScrapingAnt docs: `request-response-format`, `errors`, `credits-cost`, `api-credits-usage`, `headless-browser`, `proxy-settings`

## Existing code inspected

- `lib/scraping/oxylabs.ts`: the only code that makes scraping requests
- `lib/pipeline/scrape.ts`, `types.ts`, `logger.ts`
- `app/api/scrape/route.ts`, `lib/parsing/url-rules.ts`
- `supabase/schema.sql`, `lib/supabase/types.ts`
- `.env.example`, `.mcp.json`, `skills-lock.json`, `.claude/skills`, `package.json`
- A repo-wide search for "oxylabs"

## Decisions and assumptions

1. **Retry and concurrency stay as they are:** 2 attempts, 2 s apart, on network error, 408, 429 or 5xx. 3 article pages at a time, one source after another.
2. **Blocking response** means, from the native request: status 401, 403, 429 or 503 (after the retry), or a bot-challenge page (`cf-mitigated: challenge` header, a "Just a moment" or "Access denied" title, or a short page loading `captcha-delivery.com`).
3. Network errors, timeouts, 404 and other statuses do **not** use the fallback, so credits go only to real blocks.
4. **ScrapingAnt request:** `GET https://api.scrapingant.com/v2/general?url=...&browser=false&timeout=30`, key in the `x-api-key` header. This is datacenter proxy without a browser: 1 credit a page (10 for Google domains), 10,000 free a month. No automatic step up to browser (10 credits) or residential proxy (25 or more).
5. The free plan allows **one active request**, so ScrapingAnt calls wait in a queue. Native requests stay parallel.
6. **ScrapingAnt retry:** the same policy, plus 409 (concurrency) and 423 (detected). A non-200 API response is not charged.
7. The target's own status arrives in `Ant-page-status-code`. Anything but 200, or a challenge page, is a failed page.
8. A 403 from ScrapingAnt (bad key or no credits left) turns the fallback off for the rest of the run. Native fetching carries on.
9. **Without `SCRAPINGANT_API_KEY`** the scrape still runs, and blocked pages fail with a clear message.
10. **Credit tracking** uses ScrapingAnt's own figures: the `Ant-credits-cost` header for the run, and `GET /v2/usage` for the month. No new table.
11. Native timeout is 30 s (Oxylabs had 150 s). Requests send ordinary browser `User-Agent`, `Accept` and `Accept-Language` headers.
12. The unused `oxylabs_schedules` and `oxylabs_schedule_runs` tables leave the code. Dropping them in Supabase is a manual step for the user.
13. Older files in `prompts/` stay as a record.
14. **Cap: 13 ScrapingAnt credits per run**, so hourly runs stay under 10,000 a month (744 × 13 = 9,672). A request that could pass the cap is not sent (1 credit, or 10 for a Google domain). Such a page fails with a clear message and native fetching carries on. The summary's `fallback` shows the cap.

## Files likely to change

| File | Change |
| --- | --- |
| `lib/scraping/oxylabs.ts` | Delete |
| `lib/scraping/errors.ts`, `retry.ts` | New: `ScrapeError`, shared retry |
| `lib/scraping/native.ts` | New: native fetch and block detection |
| `lib/scraping/scrapingant.ts` | New: fallback request, queue, usage |
| `lib/scraping/fetch-page.ts` | New: `createPageFetcher()`, one per run, holding the run's fallback state and counts |
| `lib/pipeline/scrape.ts`, `types.ts` | Use the fetcher; drop the Oxylabs auth abort; add `fallback` to the summary |
| `lib/supabase/types.ts`, `supabase/schema.sql` | Remove the two Oxylabs tables, their index, RLS lines and grants |
| `.mcp.json` | Delete (it only configures Oxylabs) |
| `.agents/skills/web-scraper-api/`, `.claude/skills/web-scraper-api`, `skills-lock.json` | Remove the Oxylabs skill, its link and its lock entry |
| `.env.example`, `.env.local` | `SCRAPINGANT_API_KEY` replaces `OXYLABS_WEB_API_KEY` |
| `README.md`, `AGENTS.md` | Replace every Oxylabs reference with native fetch and ScrapingAnt |

## Implementation requirements

- Read the `fetch` guide in `node_modules/next/dist/docs/` first. Requests use `cache: "no-store"`.
- `fetchPageHtml` returns decoded HTML (charset from `Content-Type`). Empty or non-HTML responses fail.
- Log each fallback: URL, reason, credits charged.
- Summary field `fallback`: `requests`, `succeeded`, `creditsUsed`, `monthlyCreditsTotal`, `monthlyCreditsRemaining`, `periodEnd`. The monthly fields are `null` if the usage call fails or there is no key; that never fails the run. Also write it to `logs`.
- `AGENTS.md`: update the product list, skills, layers, tech stack, scraping steps, scheduler note, security lists and env table. Change nothing else.

## Security requirements

- `SCRAPINGANT_API_KEY` is read only in `lib/scraping/scrapingant.ts` (`server-only`), sent as a header, never put in a URL, logged, returned or given a `NEXT_PUBLIC_` name.
- Only stored homepage URLs and candidates that pass the existing URL rules are fetched.

## Acceptance criteria

- [ ] No Oxylabs reference remains outside `prompts/`.
- [ ] A normal page is fetched natively and uses no credits.
- [ ] A blocked page is fetched through ScrapingAnt and the summary shows the credits.
- [ ] Missing key, bad key and exhausted credits do not stop native scraping.
- [ ] Secret, body and source checks behave as before.
- [ ] Typecheck, lint and build pass.

## Checks to run

1. A temporary faked test of the fetcher and pipeline: block detection, fallback, retry, one-at-a-time queue, 403 switch-off.
2. `npm run typecheck`, `npm run lint`, `npm run build`
3. One live run with 1 source and limit 1. The fallback is checked live only if a key is set and a source blocks native fetch.

## Manual test steps expected after implementation

1. Create a free ScrapingAnt account and paste the key after `SCRAPINGANT_API_KEY=` in `.env.local`.
2. If the two old tables exist, check they are empty, then drop them in the Supabase SQL Editor:
   ```sql
   select (select count(*) from public.oxylabs_schedules) as schedules,
          (select count(*) from public.oxylabs_schedule_runs) as runs;

   drop table if exists public.oxylabs_schedule_runs, public.oxylabs_schedules;
   ```
3. `npm run dev`, and watch that terminal.
4. In Git Bash:
   ```bash
   SECRET=$(grep '^BIASLY_ADMIN_SECRET=' .env.local | cut -d= -f2 | tr -d '\r')
   curl -X POST http://localhost:3000/api/scrape \
     -H "x-biasly-admin-secret: $SECRET" \
     -H "Content-Type: application/json" \
     -d '{"sources":["<name>"],"limitPerSource":1}'
   ```
