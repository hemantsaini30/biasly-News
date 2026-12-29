# Prompt: Supabase database and data access

## Goal

Create the biasly database schema in Supabase, add a typed, server-only data access layer, and make the home and article pages read stored data instead of sample data.

Not in scope: scraping, Oxylabs, AI analysis, API routes, pgvector and related articles, cron.

## Skills read

- `AGENTS.md`
- `.agents/skills/supabase/SKILL.md`
- `.agents/skills/supabase-postgres-best-practices/SKILL.md`, with `references/schema-primary-keys.md`, `schema-constraints.md`, `schema-foreign-key-indexes.md`, `security-privileges.md`, `security-rls-basics.md`, `query-partial-indexes.md`
- Supabase changelog: new tables are no longer exposed to the Data API automatically, so grants must be explicit
- Next.js docs: `getting-started/caching.md`, `api-reference/functions/connection.md`, and the Cache Components sections of `generate-metadata.md` and `generate-static-params.md`

## Existing code inspected

- `app/page.tsx`, `app/news/[id]/page.tsx`, `lib/news/types.ts`, `lib/news/format.ts`, `lib/sample/*`, `components/news/*`
- `proxy.ts`, `next.config.ts` (`cacheComponents` and `partialPrefetching` on), `package.json` (no Supabase packages), `.env.example`, `.gitignore`, `README.md`
- No `supabase/` directory, Supabase CLI, or connected Supabase MCP server
- Live project, read-only: the URL is valid, the two keys are publishable and secret, and there are no tables
- `.env.local` (names only): the secret key is stored as `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`. No code references it.

## Decisions and assumptions

1. **The owner runs the SQL.** `supabase/schema.sql` is pasted into Supabase Dashboard → SQL Editor. API keys cannot run DDL. The script is safe to run twice.
2. **Server only, service role only.** Every read and write goes through one server client. No browser Supabase client.
3. **RLS on, no policies.** `anon` and `authenticated` get no access. `service_role` gets only the privileges the app uses, with no `delete` on articles (append-only).
4. **UUID keys** for `sources`, `articles` and `oxylabs_schedules`; identity keys for `logs` and `oxylabs_schedule_runs`.
5. **The database enforces the rules:** unique URLs, required image and published date, percentages summing to 100, allowed labels, and value ranges.
6. **`bias_score` is a generated column** (`(right − left) / 100`), so it cannot drift from the percentages.
7. **`analyzed_at` is set by a trigger** when an analysis row is inserted, so the two writes are atomic.
8. **Oxylabs IDs are `text`** to keep all digits of 64-bit integers. Columns on the two Oxylabs tables are a minimum; the Scheduler task may add to them after reading the live docs. Their query functions are written then.
9. **No `embedding` column** yet (`AGENTS.md` section 20).
10. **No seed data.** No fake articles, and no source URLs that the owner has not given.
11. **Pages render at request time** behind `<Suspense>` (`connection()`), with no `use cache`. The build does not query the database.
12. **Sample data is removed.** Until scraping and analysis exist, the home page shows an empty state.
13. **Related articles are not rendered** until embeddings exist. The component stays.

## Schema

| Table | Columns |
| --- | --- |
| `sources` | `id`, `name` unique, `listing_url` unique, `parser_strategy` null, `is_active` default true, `logo_url` null, `created_at` |
| `articles` | `id`, `source_id` → sources (restrict), `original_url` unique, `canonical_url` unique, `title`, `image_url`, `published_at`, `raw_text`, `scraped_at`, `analyzed_at` null |
| `article_analyses` | `article_id` primary key → articles (cascade), `summary`, `sentiment_score`, `sentiment_label`, `bias_score` (generated), `bias_label`, `left_percentage`, `center_percentage`, `right_percentage`, `confidence`, `framing_notes`, `loaded_terms text[]`, `disclaimer`, `model`, `created_at` |
| `logs` | `id`, `level` (info, warn, error), `event`, `message`, `context jsonb`, `created_at` |
| `oxylabs_schedules` | `id`, `source_id` unique → sources (cascade), `schedule_id` text unique, `is_active`, `created_at`, `updated_at` |
| `oxylabs_schedule_runs` | `id`, `schedule_id` → oxylabs_schedules.schedule_id (cascade), `job_id` text unique, `result_status`, `processed_at` null, `created_at` |

Required text columns reject blank strings. Indexes: `articles(source_id)`, `articles(published_at desc) where analyzed_at is not null`, `logs(created_at desc)`, `oxylabs_schedule_runs(schedule_id)`; unique constraints cover the rest. The trigger function is `security invoker` with an empty `search_path`, and `execute` is revoked from public roles.

## Data access

| File | Functions |
| --- | --- |
| `lib/supabase/server.ts` | Server-only client, created on first use, with a clear error for a missing variable |
| `lib/supabase/types.ts` | Hand-written `Database` type and row aliases |
| `lib/supabase/queries/sources.ts` | `getSources`, `getActiveSources` |
| `lib/supabase/queries/articles.ts` | `getHomeArticles`, `getArticleById`, `getArticleTitle`, `getExistingUrls`, `insertArticle`, `getPendingArticles` |
| `lib/supabase/queries/analyses.ts` | `saveArticleAnalysis` |
| `lib/supabase/queries/logs.ts` | `insertLog`, `getRecentLogs` |

Rules:

- `getExistingUrls` checks original and canonical URLs, at most 15 values per `.in()`.
- `insertArticle` and `saveArticleAnalysis` report a unique violation as "duplicate" and never overwrite.
- `getPendingArticles` left joins `article_analyses` and filters in JavaScript, never on `analyzed_at` alone. It reads in pages so the 1,000-row API limit cannot hide articles.
- Home and detail reads return only articles that have both `analyzed_at` and an analysis row. Home shows the newest 30.
- A malformed article id returns "not found" without querying.
- Query errors throw with the operation name. No `any`.

## Files likely to change

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Add `@supabase/supabase-js` 2.121.0 and `server-only` 0.0.1, pinned |
| `supabase/schema.sql` | New |
| `lib/supabase/**` | New, as above |
| `app/page.tsx` | Feed from Supabase, loading skeleton, empty state |
| `app/news/[id]/page.tsx` | Article from Supabase; remove `generateStaticParams` and sample imports |
| `app/error.tsx` | New: short message and retry button |
| `lib/sample/`, `public/sample/` | Delete, after confirming nothing else uses them |
| `.env.local` | Rename the one variable to `SUPABASE_SERVICE_ROLE_KEY`; value unchanged |
| `README.md` | Supabase setup, Node 22 or newer (required by `supabase-js`), current status |

## Visual interpretation

The design does not change. Only the data source and the states around it do.

- **Layout:** home keeps the "Top News" heading and 1 / 2 / 3 column grid. The empty state and error message sit where the grid sits.
- **Typography:** existing tokens; messages use `text-body` in `muted-foreground`.
- **Spacing:** existing container padding; 20px between the heading and the content.
- **Colors:** skeleton blocks use `secondary` and `border`, as the article skeleton does.
- **Responsiveness:** no horizontal scroll at 360px; breakpoints unchanged.
- **Pixel-perfect:** cards with real data match today's cards. Loading does not shift the header or footer.

## Security requirements

- The service role key is read only in `lib/supabase/server.ts`, which imports `server-only`.
- No secret has a `NEXT_PUBLIC_` name. No key values are printed or committed.
- `anon` cannot read or write any table.
- `auth.protect()` still runs before article content is read. Metadata reads the title only, which is public on the home cards.
- Database error details do not reach the browser.

## Acceptance criteria

- [ ] `schema.sql` runs cleanly, twice, and creates the six tables.
- [ ] Bad rows are rejected: duplicate URL, missing image or date, percentages not summing to 100, unknown label.
- [ ] Inserting an analysis sets `analyzed_at`.
- [ ] The secret key can read every table; the publishable key is denied on every table.
- [ ] `/` shows the empty state with an empty database, and cards once analyzed articles exist.
- [ ] `/news/<unknown id>` shows the not-found page.
- [ ] No secret appears in the client bundle.
- [ ] Typecheck, lint and build pass with no new warnings.

## Checks to run

1. Before handing over the SQL: run `schema.sql` twice in an in-memory Postgres (PGlite, installed in the scratch directory, with stand-in Supabase roles) and test the constraints and trigger.
2. `npm run typecheck`, `npm run lint`, `npm run build`
3. After the owner runs the SQL: a read-only script that runs each read query with the secret key and confirms the publishable key is denied.

## Manual test steps expected after implementation

1. Supabase Dashboard → SQL Editor → paste `supabase/schema.sql` → Run.
2. Restart `npm run dev`.
3. Open `http://localhost:3000`: "Top News" with the empty state.
4. Open `http://localhost:3000/news/00000000-0000-0000-0000-000000000000` signed in: not-found page.
5. To see a card, run the test-row SQL supplied with the hand-over, refresh, open the article, then run the matching delete SQL.
