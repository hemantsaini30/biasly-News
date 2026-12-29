import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { NewsCard } from "@/components/news/news-card";
import { Container } from "@/components/ui/container";
import { sampleHomeArticles } from "@/lib/sample/home-articles";

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <Container className="pt-10 pb-6">
          <h1 className="text-[1.75rem] leading-tight font-bold">Top News</h1>
          <ul className="mt-5 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {sampleHomeArticles.map((article, index) => (
              <li key={article.id}>
                <NewsCard article={article} eager={index < 3} />
              </li>
            ))}
          </ul>
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}
