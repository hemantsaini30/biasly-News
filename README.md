# biasly News

An AI-powered news analysis website: it will collect articles from configured sources, analyze them, and show readers each story's sentiment and political framing.

> **Work in progress.** The user interface, sign-in and database exist. Nothing collects or analyzes articles yet, so the home page is empty until they do.

## What works today

- **Home page** (`/`): header, topic bar, the newest 30 analyzed articles from Supabase and a footer, responsive down to 360px. Each card shows sentiment, AI-estimated framing, left / center / right percentages and confidence.
- **Article page** (`/news/[id]`): the article text with its summary, framing estimate, framing notes and loaded terms.
- **Design system** (`/design-system`): colors, type and components. Available in development only.

- **Sign-in** (`/sign-in`, `/sign-up`): Clerk authentication. The home page is public; article pages (`/news/[id]`) require an account.

Most other buttons and links are visual only.

## Planned

- Related articles with pgvector
- Scraping with the Oxylabs Web Scraper API and Scheduler
- Article analysis with the Vercel AI SDK and OpenAI
- Hourly pipeline run by Vercel Cron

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

The other variables are not used yet.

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

## Built with

Next.js 16, React 19, TypeScript and Tailwind CSS 4, with shadcn/ui conventions and Lucide icons.

## Project layout

| Path | Contents |
| --- | --- |
| `app/` | Pages, layout and design tokens (`globals.css`) |
| `components/` | UI, news and layout components |
| `lib/supabase/` | Server-only database client, types and queries |
| `supabase/schema.sql` | Database tables, constraints and access rules |
| `prompts/` | Implementation plans written before each feature |
| `AGENTS.md` | Product rules and architecture for AI coding agents |
