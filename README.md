# biasly News

**AI-powered news analysis.** biasly collects articles from configured news sources, analyzes each one with Google Gemini, and shows readers its sentiment and political framing next to the story.

**[Live demo](https://biasly-news-alpha.vercel.app)** · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Deployment](#deployment)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-pgvector-3FCF8E?logo=supabase&logoColor=white)

> Political framing is an **AI estimate**, not an objective judgement.

![biasly home page: news cards with sentiment, framing label, left, center and right split, and confidence](docs/screenshots/home.jpg)

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Running the pipeline](#running-the-pipeline)
- [Deployment](#deployment)
- [Security](#security)
- [Project structure](#project-structure)

## Screenshots

### Article analysis

The article sits beside its framing estimate, confidence and AI summary.

![Article page with bias analysis and AI summary panels](docs/screenshots/article.jpg)

### Framing details and related stories

Framing notes, loaded terms and similar stories matched with pgvector.

![Framing notes, loaded terms and related stories](docs/screenshots/article-framing.jpg)

### Mobile

| News feed | Article |
| :---: | :---: |
| <img src="docs/screenshots/home-mobile.jpg" alt="News feed on a phone" width="300"> | <img src="docs/screenshots/article-mobile.jpg" alt="Article page on a phone" width="300"> |

<sub>Headlines and photos in the screenshots belong to their publishers.</sub>

## Features

- **News feed**: analyzed articles, newest first, 9 per page. Each card shows sentiment, framing label, left / center / right split and confidence.
- **Article analysis**: full text with a neutral summary, framing estimate, framing notes, loaded terms and a disclaimer.
- **Related articles**: up to five similar stories, matched by embedding similarity with pgvector.
- **Authentication**: Clerk sign-in. The feed is public; article pages require an account.
- **Automated ingestion**: a daily Vercel Cron job scrapes active sources and analyzes new articles.
- **Quality gate**: only real articles with a body, image and publish date are stored, with URL deduplication.
- **Responsive UI**: works down to 360px.

The newsletter banner and some navigation links are visual only.

## How it works

```mermaid
flowchart LR
    C[Vercel Cron<br/>or manual POST] --> S[Scrape<br/>fetch, ScrapingAnt fallback]
    S --> P[Parse and validate<br/>Cheerio]
    P --> DB[(Supabase<br/>Postgres + pgvector)]
    DB --> A[Analyze and embed<br/>Gemini]
    A --> DB
    DB --> W[Next.js web app]
```

1. **Scrape.** Story links are read from each active source's homepage. Non-article pages and already stored URLs are skipped.
2. **Validate.** Each article page is cleaned and checked before it is inserted. Scraping only ever adds articles.
3. **Analyze.** Every article without an analysis is summarized and scored by `gemini-3.5-flash-lite`. The output is validated with Zod, retried once if invalid, and otherwise not saved.
4. **Embed.** `gemini-embedding-001` produces a 1536-dimension vector for similarity search.
5. **Publish.** An article appears on the site once its analysis and embedding are both saved.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn/ui conventions, Lucide icons |
| Authentication | Clerk |
| Database | Supabase (Postgres, pgvector) |
| AI | Vercel AI SDK, Google Gemini |
| Scraping | Node.js `fetch`, ScrapingAnt fallback, Cheerio |
| Validation | Zod |
| Scheduling | Vercel Cron |

## Getting started

### Prerequisites

- Node.js 22 or newer
- A [Clerk](https://clerk.com) application
- A [Supabase](https://supabase.com) project
- A [Google AI Studio](https://aistudio.google.com/apikey) API key
- Optional: a [ScrapingAnt](https://scrapingant.com) API key, for sites that block direct requests

### Installation

```bash
git clone https://github.com/hemantsaini30/biasly-News.git
cd biasly-News
npm install
cp .env.example .env.local
```

### Environment variables

Fill in `.env.local`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk server key |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only database access |
| `GOOGLE_AI_API_KEY` | For analysis | Gemini analysis and embeddings |
| `BIASLY_ADMIN_SECRET` | For manual runs | Any long random string |
| `SCRAPINGANT_API_KEY` | No | Fallback for blocked pages |
| `ANALYSIS_BATCH_SIZE` | No | Articles per analysis batch (default 5) |

Keep the Clerk sign-in and sign-up URL values that `.env.example` already provides.

### Database setup

Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase Dashboard's SQL Editor. It enables pgvector, creates the tables and access rules, and is safe to run again.

Then add at least one source, using the address of its homepage:

```sql
insert into public.sources (name, listing_url)
values ('<name>', '<homepage URL>')
on conflict (name) do nothing;
```

### Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The feed stays empty until you have scraped and analyzed some articles.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Check TypeScript types |
| `npm run lint` | Run ESLint |

## Running the pipeline

Progress is logged in the terminal running the server.

### API reference

| Endpoint | Auth | Description |
| --- | --- | --- |
| `POST /api/scrape` | `x-biasly-admin-secret` header | Collect new articles |
| `POST /api/analyze` | `x-biasly-admin-secret` header | Analyze and embed pending articles |
| `GET /api/cron/pipeline` | `Authorization: Bearer <CRON_SECRET>` | Scrape, then analyze (Vercel Cron only) |

### Scrape

```bash
curl -X POST http://localhost:3000/api/scrape \
  -H "x-biasly-admin-secret: <your BIASLY_ADMIN_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"sources":["<name>"],"limitPerSource":2}'
```

The body is optional. By default every active source is scraped for up to 5 new articles (maximum 20). The response summarizes what was found, skipped, rejected and stored.

Pages are fetched directly. If a site blocks the request (401, 403, 429, 503 or a bot-challenge page), ScrapingAnt is used without a browser, capped at 13 credits per run.

### Analyze

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "x-biasly-admin-secret: <your BIASLY_ADMIN_SECRET>"
```

An optional body narrows the run: `{"limit": 5}` or `{"articleIds": ["<id>"]}`. A run stops starting new articles after four minutes and reports how many remain; call it again to finish.

## Deployment

The app is built for Vercel and runs at [biasly-news-alpha.vercel.app](https://biasly-news-alpha.vercel.app). The demo uses a Clerk development instance, so sign-in shows a "Development mode" notice.

1. Import the repository into Vercel.
2. Add the variables above to the project. Add them to the Preview environment too if you want branch previews to build.
3. Add `CRON_SECRET` (16 or more random characters) in the Vercel project settings only, not in `.env.local`.
4. Deploy. With the repository connected, every push to `main` deploys to production.

Clerk production keys require a domain you own. On a `*.vercel.app` address, use development keys.

[`vercel.json`](vercel.json) runs `/api/cron/pipeline` once a day within the 06:00 UTC hour, which is the most frequent schedule the Hobby plan allows. Cron jobs run on production deployments only; use **Settings → Cron Jobs → Run** to trigger one by hand.

Under `npm run dev` the cron route skips the secret check, so you can test it locally:

```bash
curl http://localhost:3000/api/cron/pipeline
```

## Security

- Only `NEXT_PUBLIC_*` variables reach the browser. Never give a secret that prefix.
- Scraping, AI calls and database writes run on the server only.
- Row level security is enabled on every table with no public policies.
- Action routes require a shared secret sent as a header, never in the URL.

## Project structure

| Path | Contents |
| --- | --- |
| `app/` | Pages, API routes and design tokens |
| `components/` | Layout, news and UI components |
| `lib/scraping/`, `lib/parsing/` | Page fetching; link and article extraction |
| `lib/ai/` | Gemini models, output schema, analysis and embeddings |
| `lib/pipeline/` | Scrape and analysis orchestration, logging |
| `lib/supabase/` | Server-only database client, types and queries |
| `supabase/schema.sql` | Tables, indexes, functions and access rules |
| `docs/screenshots/` | Images used in this README |
| `prompts/` | Implementation plans for each feature |
| `AGENTS.md` | Product rules and architecture for AI coding agents |

A design system preview is available at `/design-system` in development only.
