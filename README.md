# biasly News

An AI-powered news analysis website: it will collect articles from configured sources, analyze them, and show readers each story's sentiment and political framing.

> **Work in progress.** The user interface, sign-in and database exist. Articles can be scraped and analyzed on demand, and the home page shows only analyzed articles.

## What works today

- **Home page** (`/`): header, topic bar, the newest 30 analyzed articles from Supabase and a footer, responsive down to 360px. Each card shows sentiment, AI-estimated framing, left / center / right percentages and confidence.
- **Article page** (`/news/[id]`): the article text with its summary, framing estimate, framing notes and loaded terms.
- **Design system** (`/design-system`): colors, type and components. Available in development only.

- **Scraping** (`POST /api/scrape`): collects new articles from the stored sources with Node.js `fetch`, falling back to [ScrapingAnt](https://scrapingant.com) for sites that block it.
- **Analysis** (`POST /api/analyze`): Google Gemini, through the Vercel AI SDK, summarizes each stored article and estimates its sentiment and political framing.
- **Sign-in** (`/sign-in`, `/sign-up`): Clerk authentication. The home page is public; article pages (`/news/[id]`) require an account.

Most other buttons and links are visual only.

Political framing labels will always be presented as AI estimates, not objective fact.

## Run it locally

You need Node.js 22 or newer, a [Clerk](https://clerk.com) application and a [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/hemantsaini30/biasly-News.git
cd biasly-News
npm install
cp .env.example .env.local
```

In `.env.local`, set:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the Clerk Dashboard
- `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (the secret key) from the Supabase project settings. Never give the secret key a `NEXT_PUBLIC_` name: that prefix is for values the browser may see.

For scraping, also set `BIASLY_ADMIN_SECRET` (any long random string) and, optionally, `SCRAPINGANT_API_KEY` (from a free [ScrapingAnt](https://scrapingant.com) account) for sites that block direct requests. For analysis, set `GOOGLE_AI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/apikey)). The other variables are not used yet.

Create the tables: paste [`supabase/schema.sql`](supabase/schema.sql) into the Supabase Dashboard's SQL Editor and run it. It is safe to run again.

Then start the server:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Check TypeScript types |
| `npm run lint` | Run ESLint |

## Scraping

Add the sources to scrape in the Supabase SQL Editor. Each one needs a name and the address of its homepage:

```sql
insert into public.sources (name, listing_url)
values ('<name>', '<homepage URL>')
on conflict (name) do nothing;
```

With the server running, start a scrape and watch the server's terminal for progress:

```bash
curl -X POST http://localhost:3000/api/scrape \
  -H "x-biasly-admin-secret: <your BIASLY_ADMIN_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"sources":["<name>"],"limitPerSource":2}'
```

The body is optional. Without it, every active source is scraped for up to 5 new articles each; the maximum is 20. The response is a summary of what was found, skipped, rejected and stored. Articles are only ever added.

Pages are fetched directly. When a site blocks that (status 401, 403, 429 or 503, or a bot-challenge page), the page is fetched through ScrapingAnt without a browser, spending at most 13 credits a run. The summary's `fallback` field shows the credits used and what is left for the month. Without the key, blocked pages are reported as failed.

## Analysis

With the server running, analyze every article that has no analysis yet:

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "x-biasly-admin-secret: <your BIASLY_ADMIN_SECRET>"
```

An optional JSON body narrows the run: `{"limit": 5}` or `{"articleIds": ["<id>"]}`. Output that fails validation is retried once and otherwise not saved. A run stops starting new articles after four minutes and reports how many remain, so call it again to finish them.

## Automatic runs

[`vercel.json`](vercel.json) has Vercel Cron call `GET /api/cron/pipeline` once a day, within the 06:00 UTC hour. It scrapes every active source, then analyzes every pending article. Once a day is the most the Hobby plan allows.

Before deploying, add the variables from `.env.example` and a `CRON_SECRET` (16 or more random characters) to the Vercel project. Cron jobs run on production deployments only; **Settings → Cron Jobs → Run** starts one by hand.

The route refuses requests without that secret, except under `npm run dev`:

```bash
curl http://localhost:3000/api/cron/pipeline
```

## Built with

Next.js 16, React 19, TypeScript and Tailwind CSS 4, with shadcn/ui conventions and Lucide icons.

## Project layout

| Path | Contents |
| --- | --- |
| `app/` | Pages, layout and design tokens (`globals.css`) |
| `components/` | UI, news and layout components |
| `lib/supabase/` | Server-only database client, types and queries |
| `lib/scraping/`, `lib/parsing/` | Page fetching; link and article extraction |
| `lib/ai/` | Gemini model, output schema and article analysis |
| `lib/pipeline/` | Scrape and analysis orchestration, logging |
| `supabase/schema.sql` | Database tables, constraints and access rules |
| `prompts/` | Implementation plans written before each feature |
| `AGENTS.md` | Product rules and architecture for AI coding agents |
