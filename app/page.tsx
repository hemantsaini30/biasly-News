import { connection } from "next/server";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LoadErrorBoundary } from "@/components/news/load-error";
import { NewsCard } from "@/components/news/news-card";
import { newsGridClass, NewsGridSkeleton } from "@/components/news/news-grid";
import { Pagination } from "@/components/news/pagination";
import { Container } from "@/components/ui/container";
import { parsePage } from "@/lib/news/pagination";
import { getHomeArticles } from "@/lib/supabase/queries/articles";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <Container className="pt-10 pb-6">
          <h1 className="text-[1.75rem] leading-tight font-bold">Top News</h1>
          <LoadErrorBoundary className="mt-5">
            <Suspense fallback={<NewsGridSkeleton />}>
              <NewsFeed searchParams={searchParams} />
            </Suspense>
          </LoadErrorBoundary>
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}

async function NewsFeed({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  // Read at request time, so new articles show and the build needs no database.
  await connection();
  const { page: requested } = await searchParams;
  const { articles, page, totalPages } = await getHomeArticles(
    parsePage(requested),
  );

  if (articles.length === 0) {
    return (
      <p className="mt-5 text-body text-muted-foreground">
        No analyzed articles yet.
      </p>
    );
  }

  return (
    <>
      <ul className={newsGridClass}>
        {articles.map((article, index) => (
          <li key={article.id}>
            <NewsCard article={article} eager={index < 3} />
          </li>
        ))}
      </ul>
      <Pagination page={page} totalPages={totalPages} />
    </>
  );
}
