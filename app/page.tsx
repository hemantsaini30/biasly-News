import { connection } from "next/server";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LoadErrorBoundary } from "@/components/news/load-error";
import { NewsCard } from "@/components/news/news-card";
import { newsGridClass, NewsGridSkeleton } from "@/components/news/news-grid";
import { Container } from "@/components/ui/container";
import { getHomeArticles } from "@/lib/supabase/queries/articles";

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <Container className="pt-10 pb-6">
          <h1 className="text-[1.75rem] leading-tight font-bold">Top News</h1>
          <LoadErrorBoundary className="mt-5">
            <Suspense fallback={<NewsGridSkeleton />}>
              <NewsFeed />
            </Suspense>
          </LoadErrorBoundary>
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}

async function NewsFeed() {
  // Read at request time, so new articles show and the build needs no database.
  await connection();
  const articles = await getHomeArticles();

  if (articles.length === 0) {
    return (
      <p className="mt-5 text-body text-muted-foreground">
        No analyzed articles yet.
      </p>
    );
  }

  return (
    <ul className={newsGridClass}>
      {articles.map((article, index) => (
        <li key={article.id}>
          <NewsCard article={article} eager={index < 3} />
        </li>
      ))}
    </ul>
  );
}
