# pgvector and Related Articles (AGENTS.md section 20)

## Goal

Enable pgvector, store a 1536-dimension embedding for every analyzed article, and show up to 5 similar articles on the news details page.

## Skills read

- `.agents/skills/supabase` (and `supabase-postgres-best-practices`)
- `.agents/skills/ai-sdk`

## Existing code inspected

- `supabase/schema.sql`, `lib/supabase/types.ts`, `lib/supabase/queries/{articles,analyses}.ts`
- `lib/pipeline/{analyze,types}.ts`, `lib/ai/{model,analyze-article,schema}.ts`, `app/api/analyze/route.ts`
- `app/news/[id]/page.tsx`, `components/news/related-articles.tsx` (exists, not wired in), `components/news/article-skeleton.tsx`, `lib/news/types.ts`
- `node_modules/@ai-sdk/google/docs/15-google.mdx` (embedding models)

## Decisions and assumptions

1. **Embedding model: Gemini `gemini-embedding-001` with `outputDimensionality: 1536` and `taskType: "SEMANTIC_SIMILARITY"`** (user's choice, replaces OpenAI in AGENTS.md). Uses the existing `GOOGLE_AI_API_KEY`. No new package.
2. **Embedding input:** title plus the start of `raw_text`, capped at about 6,000 characters to stay within the model's input limit.
3. **Atomicity:** the analysis is saved as soon as it is valid, so a failed embedding call does not waste it. `analyzed_at` is set only once the embedding is saved too. A new article whose embedding failed stays off the home page until a later run backfills it.
4. **Already analyzed articles** keep their `analyzed_at`, stay visible, and only get an embedding (no second analysis).
5. **Ordering by cosine distance needs a database function**, because supabase-js cannot order by `<=>`.
6. **IVFFlat** (as AGENTS.md requires) with `lists = 10`, and the query probes all 10 lists. With this little data, default probing would return too few rows.

## Files likely to change

| File | Change |
| --- | --- |
| `supabase/schema.sql` | Extension, column, index, trigger, `match_related_articles` function, grants |
| `lib/supabase/types.ts` | `embedding` column, `Functions.match_related_articles` |
| `lib/ai/model.ts` | Embedding model id, dimensions, factory |
| `lib/ai/embed-article.ts` | New: build input, call `embed`, validate length |
| `lib/supabase/queries/analyses.ts` | `saveArticleEmbedding` |
| `lib/supabase/queries/articles.ts` | Pending detection, `getRelatedArticles`, embedding in `getArticleById` |
| `lib/pipeline/analyze.ts`, `lib/pipeline/types.ts` | Embed step, backfill, `embedded` count |
| `app/news/[id]/page.tsx` | Render `RelatedArticles` |
| `AGENTS.md`, `.env.example` | Gemini embeddings instead of OpenAI; drop `OPENAI_API_KEY` |

## Implementation requirements

### Database (safe to re-run, no data removed)

- `create extension if not exists vector with schema extensions;`
- `alter table public.article_analyses add column if not exists embedding extensions.vector(1536);` (nullable)
- `create index if not exists ... using ivfflat (embedding extensions.vector_cosine_ops) with (lists = 10);`
- Replace the insert-only trigger with one that fires `after insert or update of embedding`, only when `new.embedding is not null`, and sets `analyzed_at = coalesce(analyzed_at, now())`.
- `match_related_articles(p_article_id uuid, p_embedding extensions.vector(1536), p_limit int default 5)`:
  - returns `id, title, source_name, image_url, published_at, raw_text`
  - joins `article_analyses`, `articles`, `sources`
  - keeps rows with a non-null embedding, a non-null `analyzed_at`, and a different article id
  - orders by cosine distance, limit capped at 5
  - `stable`, `security invoker`, empty `search_path`, sets `ivfflat.probes = 10`
- Revoke `execute` from `public`, `anon`, `authenticated`; grant it to `service_role`.
- Keep the final `notify pgrst, 'reload schema';`.

### Analysis pipeline

- Pending means either no `article_analyses` row (LEFT JOIN check, as now) or a row with `embedding is null`. Query the second set with a filter on `article_analyses` itself, paginated; do not download vectors.
- No row: analyze, save, then embed and save the embedding.
- Row without embedding: embed and save the embedding only.
- Reuse the existing concurrency, batching, deadline, abort signal, and stop-on-quota/bad-key handling. The "model not available" message must name the model that failed.
- `limit` and `articleIds` apply to both kinds of pending article.
- Summary and logs: `analyzed` counts new analyses; new `embedded` counts saved embeddings. `remaining` and the final status must count an article as done only when it has its embedding.
- `POST /api/analyze` keeps its request shape and admin secret check.

### Related articles UI

- `getRelatedArticles(articleId, embedding)` in `lib/supabase/queries/articles.ts`, service role, calls the function.
- The embedding is used server-side only and is never passed to a component.
- Render the existing `RelatedArticles` below the article body in the left column (DOM order: article, sidebar, related), using the existing grid rows.
- No section when the article has no embedding or there are no matches.
- A related-articles query failure is logged and hides the section; it must not break the article.
- `auth.protect()` still runs before any article data is read.

### Visual and layout

The existing component already matches the details page design: top rule, "Related Stories" 18px bold heading, two-column rows (one column below 640px and between 1024px and 1279px), thumbnail about 118x100, source, 16px bold title clamped to 3 lines, date and read time, whole row clickable. No new colors, fonts, or spacing tokens. Below 1024px it appears after the sidebar cards.

## Security requirements

- Google key and service role key stay in `server-only` modules.
- The database function is not callable with the publishable key.
- No new browser-exposed variables, no vectors sent to the browser.

## Acceptance criteria

- The SQL runs cleanly twice.
- `POST /api/analyze` backfills existing analyses without creating new ones, and new articles get both.
- A second run reports nothing pending.
- Details page shows up to 5 other analyzed articles, most similar first, never itself.
- No section for an article without an embedding.

## Checks to run

- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Manual test steps

1. In Supabase Dashboard, SQL Editor, paste and run all of `supabase/schema.sql`. Run it **before** using the new code.
2. `npm run dev`
3. Backfill, and watch the dev server terminal:
   ```bash
   curl -X POST http://localhost:3000/api/analyze \
     -H "x-biasly-admin-secret: $BIASLY_ADMIN_SECRET" \
     -H "Content-Type: application/json" -d '{"limit": 3}'
   ```
   Then repeat without `-d` to process the rest. Repeat until `remaining` is 0.
4. In the SQL Editor, both counts should match:
   ```sql
   select count(*), count(embedding) from public.article_analyses;
   ```
5. Sign in, open an article, check Related Stories, and click one.
6. Check the page at widths of about 390px, 1100px, and 1440px.
