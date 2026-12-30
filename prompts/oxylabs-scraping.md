# Prompt: Oxylabs scraping pipeline

## Goal

`POST /api/scrape` runs the scrape-to-insert pipeline (`AGENTS.md` sections 9 to 13 and 16): load active sources, fetch each homepage through Oxylabs, pick real article links, scrape and validate each article, and insert the good ones into Supabase.

Not in scope: Oxylabs Scheduler, Vercel Cron, AI analysis, pgvector, `GET /api/sources`, `GET /api/logs`, UI changes, schema changes. The pipeline takes the homepage HTML as an input, so the Scheduler task can reuse it.

## Skills read

- `AGENTS.md`
- `.agents/skills/web-scraper-api/SKILL.md` (the Oxylabs skill in this repo)
- `.agents/skills/supabase/SKILL.md`
- Next.js docs: `route-handlers.md`, `route.md`, `route-segment-config/maxDuration.md`

## Existing code inspected

- `lib/supabase/**`: `getActiveSources`, `getExistingUrls`, `insertArticle`, `insertLog` already exist
- `supabase/schema.sql`: unique URLs, required image and date; `service_role` can only read `sources`
- `proxy.ts`, `next.config.ts` (`cacheComponents` on), `package.json` (no Cheerio or Zod), `.env.example`
- `components/news/*`: images use `unoptimized`, so no `remotePatterns` are needed
- Live database, read-only: `sources`, `articles` and `logs` are all empty
- `.env.local` (names only): no `OXY_WSA_*` and no `BIASLY_ADMIN_SECRET`

## Oxylabs MCP server

`.mcp.json` (already added) connects `https://mcp.oxylabs.io/web-api-mcp` and reads `OXYLABS_WEB_API_KEY` from the environment. It is a development tool for looking at source pages. **The app does not use it.** The app calls the Web Scraper API with `OXY_WSA_USERNAME` and `OXY_WSA_PASSWORD`, which is a different credential.

## Decisions and assumptions

1. Oxylabs call: `POST https://realtime.oxylabs.io/v1/queries`, `source: "universal"`, Basic auth. No JavaScript rendering unless a source proves to need it.
2. Parsers are chosen by `sources.parser_strategy`. Empty means generic. Add a specific strategy only for a chosen source that needs one. No source URLs in code.
3. Defaults: all active sources, 5 new valid articles per source, maximum 20.
4. Cost cap: per source, 1 homepage request and at most 3 × limit article requests (not counting retries).
5. Sources run one after another; article pages run 3 at a time.
6. A page must identify itself as an article (`og:type` or JSON-LD). This is stricter than `AGENTS.md` requires.
7. The owner adds sources with SQL. Homepage URLs come from the owner.

## Files likely to change

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Add `cheerio` 1.2.0 and `zod` 4.6.7, pinned |
| `lib/scraping/oxylabs.ts` | New: fetch one page's HTML |
| `lib/parsing/url-rules.ts` | New: normalize, reject list, article URL checks, strategies |
| `lib/parsing/homepage-links.ts` | New: story card links |
| `lib/parsing/article.ts` | New: extract and clean one article |
| `lib/parsing/validate.ts` | New: content gate with reasons |
| `lib/pipeline/scrape.ts`, `types.ts`, `logger.ts` | New: orchestration, result types, logging |
| `lib/api/admin-auth.ts` | New: admin secret check |
| `app/api/scrape/route.ts` | New: thin `POST` handler |
| `README.md` | Scraping setup and MCP setup |

## Implementation requirements

**Fetch**
- 180 s timeout, one retry on network error, 429 or 5xx.
- Fail when the target's `status_code` is not 200 or the content is empty. Validate the response shape with Zod.
- A 401 from Oxylabs stops the whole run with a clear message.

**Homepage links**
- Drop `header`, `nav`, `footer`, `aside` and hidden elements; prefer `main`.
- Take links from story cards and headlines only.
- Resolve to absolute URLs, strip fragments and tracking parameters, dedupe, keep page order.

**URL rules**
- Same site as the source's homepage, `http` or `https` only.
- Reject the homepage and everything on the non-article reject list. Video pages are judged by the content gate.
- Accept only article-shaped paths: a date, a long numeric ID, or a long slug. When unsure, reject. A source strategy may set its own pattern.

**Article extraction**
- Title, canonical URL, image and published date from JSON-LD, meta tags, then the DOM.
- Body from article paragraphs. Remove scripts, styles, ads, newsletter and subscription blocks, related and most-viewed blocks, share text and navigation labels.
- Split a single large block into paragraphs. Store paragraphs separated by a blank line.

**Content gate**
- Require an article URL, a specific title, an image, a valid published date that is not in the future, and either 3 meaningful paragraphs or 900 characters.
- Reject when the canonical URL points to a listing page, or the body is mostly links, captions or headlines.
- Each rejection has a named reason.

**Pipeline**
- Check candidates with `getExistingUrls` (15 per query) before scraping details.
- Insert with `insertArticle` only. Never update or delete. A unique violation counts as a duplicate.
- Stop a source once the limit is inserted or the cap is reached.
- One source or article failing does not stop the run.
- Log every step in `AGENTS.md` section 9 to the console with a `[scrape]` prefix. Store run start, per-source result, errors and final summary in `logs`. A logging failure never breaks the run.

**Route**
- Optional JSON body, validated with Zod: `{ "sources": string[], "limitPerSource": 1-20 }`. `sources` are stored source names.
- `400` for a bad body or unknown source name, `401` for the secret, `409` when there are no active sources, `500` with a generic message otherwise.
- Returns the summary: status, sources checked, candidates found and rejected, duplicates skipped, detail pages scraped, articles inserted, rejected and failed, duration, rejection reasons with counts.
- `export const maxDuration = 300`.

## Security requirements

- `x-biasly-admin-secret` is compared in constant time. A missing server variable rejects every request.
- All new `lib` modules that read secrets or call services import `server-only`.
- Credentials are never logged, returned or given a `NEXT_PUBLIC_` name. `.mcp.json` holds no key.
- Only same-site candidate links are fetched. Scraped text is stored and shown as plain text.

## Acceptance criteria

- [ ] No or wrong secret gives `401`, and nothing is fetched.
- [ ] Unknown source name gives `400`; no active sources gives `409`.
- [ ] A run inserts only valid articles, at most the limit per source.
- [ ] A second run skips stored URLs without scraping them again.
- [ ] No homepage, section or listing page is stored.
- [ ] Console shows progress; the response and `logs` hold the summary.
- [ ] Typecheck, lint and build pass.

## Checks to run

1. Parser and URL-rule tests with a throwaway script in the scratch directory.
2. `npm run typecheck`, `npm run lint`, `npm run build`
3. `401`, `400` and `409` cases against the dev server.
4. One live run with 1 source and 1 article, if credentials and sources are in place.

## Manual test steps expected after implementation

1. Fill `OXY_WSA_USERNAME`, `OXY_WSA_PASSWORD` and `BIASLY_ADMIN_SECRET` in `.env.local`.
2. Supabase Dashboard → SQL Editor, with real names and homepage URLs:
   ```sql
   insert into public.sources (name, listing_url, parser_strategy)
   values ('<name>', '<homepage URL>', null)
   on conflict (name) do nothing;
   ```
3. `npm run dev`, and watch that terminal.
4. In Git Bash:
   ```bash
   curl -X POST http://localhost:3000/api/scrape \
     -H "x-biasly-admin-secret: <your BIASLY_ADMIN_SECRET>" \
     -H "Content-Type: application/json" \
     -d '{"sources":["<name>"],"limitPerSource":2}'
   ```
5. Run it again: the same articles are reported as duplicates.
6. Check the `articles` and `logs` tables in Supabase. The home page stays empty until AI analysis exists.
