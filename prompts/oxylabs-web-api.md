# Prompt: Switch scraping to the Oxylabs Web API

## Goal

Fetch pages through the Oxylabs **Web API** (one API key) instead of the Web Scraper API (username and password). `POST /api/scrape` keeps the same request, response and pipeline rules.

Not in scope: Vercel Cron, AI analysis, schema changes, parser changes beyond what the live run shows is needed.

## Skills read

- `AGENTS.md`
- `.agents/skills/web-scraper-api/SKILL.md` (covers the old product only, so it no longer applies)
- `.agents/skills/supabase/SKILL.md`
- Oxylabs docs: `products/web-api/scrape.md`, `products/web-api/authentication.md`, `products/web-api/scrape/delivery-modes.md`, `products/web-api/troubleshooting.md`, `api-reference/errors-and-status-codes.md`

## Existing code inspected

- `lib/scraping/oxylabs.ts`: the only code that knows which Oxylabs product is used
- `lib/pipeline/scrape.ts`, `types.ts`: `getHomepageHtml` exists only for the Scheduler
- `.env.example`, `.env.local` (names only), `README.md`, `AGENTS.md`

## Decisions and assumptions

1. Request: `POST https://webapi.oxylabs.io/v1/scrape`, `Authorization: Bearer <key>`, body `{ "url": "...", "output": ["html"] }`. No JavaScript rendering.
2. The HTML is in `results[0].html`.
3. The key is `OXYLABS_WEB_API_KEY`. The same key works for the MCP server, which reads it from the system environment rather than `.env.local`.
4. **Not documented:** how a target page's own 404 or 403 is reported. Such a page should fail the content gate. The live run checks this.
5. **No Scheduler:** the Web API docs show none. The hourly run will be Vercel Cron calling the same pipeline (a later task). The two `oxylabs_schedule*` tables stay, unused.

## Files likely to change

| File | Change |
| --- | --- |
| `lib/scraping/oxylabs.ts` | New endpoint, auth, body, response schema and errors |
| `lib/pipeline/scrape.ts`, `types.ts` | Remove `getHomepageHtml` |
| `.env.example` | `OXYLABS_WEB_API_KEY` replaces `OXY_WSA_USERNAME` and `OXY_WSA_PASSWORD` |
| `.env.local` | Remove the two empty `OXY_WSA_*` lines |
| `README.md` | Setup and planned features |
| `AGENTS.md` | Product list, tech stack, env table, and Scheduler rules (below) |

## Implementation requirements

**Fetch**
- 150 s timeout. One retry on network error, 408, 429 or 5xx.
- `401` (empty body) or `403` stops the whole run with a clear message, as does a missing key.
- Other failures report the status and the error `title` from Oxylabs.
- Validate the response with Zod. Empty HTML is a failure.

**`AGENTS.md`**
- Replace "Web Scraper API" and "Oxylabs Scheduler" with the Web API and Vercel Cron in the product list, skills list, architecture and tech stack.
- Section 18 becomes the hourly pipeline: Vercel Cron calls `GET /api/cron/pipeline`, which runs the scrape pipeline, then analysis. Keep the `CRON_SECRET` rules and "analysis still runs if scraping fails". Drop the Oxylabs schedule, job ID and orphan rules.
- Remove the schedule routes and tables from sections 7, 9, 14 and 16, and fix the env table.
- Change nothing else.

## Security requirements

- The key is read only in `lib/scraping/oxylabs.ts` (`server-only`), never logged, returned or given a `NEXT_PUBLIC_` name.

## Acceptance criteria

- [ ] No key, or a rejected key, fails the run with a clear message.
- [ ] A run with 1 source and limit 1 stores one real article.
- [ ] The secret, body and source checks behave as before.
- [ ] No `OXY_WSA` reference remains outside `prompts/` and `.agents/`.
- [ ] Typecheck, lint and build pass.

## Checks to run

1. The faked end-to-end test, updated for the new request and response.
2. `npm run typecheck`, `npm run lint`, `npm run build`
3. One live run with 1 source and limit 1, if the key and a source are in place.

## Manual test steps expected after implementation

1. Paste the key after `OXYLABS_WEB_API_KEY=` in `.env.local`.
2. Add a source in the Supabase SQL Editor:
   ```sql
   insert into public.sources (name, listing_url)
   values ('<name>', '<homepage URL>')
   on conflict (name) do nothing;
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
