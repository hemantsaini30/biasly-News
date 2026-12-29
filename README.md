# biasly News

An AI-powered news analysis website: it will collect articles from configured sources, analyze them, and show readers each story's sentiment and political framing.

> **Work in progress.** Only the user interface exists so far, and it runs on sample data. The source names, dates, sentiment and framing scores on the home page are made up, the headlines are unverified, and the photos are crops from a design mockup. None of it is real news or real analysis.

## What works today

- **Home page** (`/`): header, topic bar, a grid of 12 news cards and a footer, responsive down to 360px. Each card shows sentiment, AI-estimated framing, left / center / right percentages and confidence.
- **Design system** (`/design-system`): colors, type and components. Available in development only.

Most buttons and links are visual only, and article links lead to a 404 because the details page is not built yet.

## Planned

- News details page with the full analysis and related articles
- Sign-in with Clerk
- Storage in Supabase, with pgvector for related articles
- Scraping with the Oxylabs Web Scraper API and Scheduler
- Article analysis with the Vercel AI SDK and OpenAI
- Hourly pipeline run by Vercel Cron

Political framing labels will always be presented as AI estimates, not objective fact.

## Run it locally

You need Node.js 20.9 or newer. No API keys or environment variables are needed yet.

```bash
git clone https://github.com/hemantsaini30/biasly-News.git
cd biasly-News
npm install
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
| `lib/sample/` | Sample data, to be replaced by database queries |
| `prompts/` | Implementation plans written before each feature |
| `AGENTS.md` | Product rules and architecture for AI coding agents |
