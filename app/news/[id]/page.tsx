import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AiSummaryCard } from "@/components/news/ai-summary-card";
import { ArticleHeading } from "@/components/news/article-heading";
import { BiasAnalysisCard } from "@/components/news/bias-analysis-card";
import { BiasDistribution } from "@/components/news/bias-distribution";
import { FramingDetailsCard } from "@/components/news/framing-details-card";
import { NewsletterBanner } from "@/components/news/newsletter-banner";
import { RelatedArticles } from "@/components/news/related-articles";
import { Container } from "@/components/ui/container";
import {
  getSampleArticleDetail,
  getSampleRelatedArticles,
  sampleArticleIds,
} from "@/lib/sample/article-details";

export function generateStaticParams() {
  return sampleArticleIds.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/news/[id]">): Promise<Metadata> {
  const { id } = await params;
  const article = getSampleArticleDetail(id);
  if (!article) return {};

  return { title: `${article.title} | biasly News` };
}

export default async function NewsDetailsPage({
  params,
}: PageProps<"/news/[id]">) {
  const { id } = await params;
  const article = getSampleArticleDetail(id);
  if (!article) notFound();

  return (
    <>
      <SiteHeader showTopics={false} isHome={false} />

      <main className="flex-1">
        <Container className="pt-6 pb-8 lg:pt-10">
          {/* DOM order is the small-screen order: article, sidebar, related. */}
          <div className="grid gap-y-10 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:grid-rows-[auto_1fr] lg:gap-x-12">
            <article className="min-w-0 lg:pt-3">
              <ArticleHeading article={article} />

              <div className="relative mt-5 aspect-[528/281] overflow-hidden rounded-md bg-secondary">
                {/* Source image hosts are not known yet, so skip optimization. */}
                <Image
                  src={article.image_url}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  fetchPriority="high"
                  className="object-cover"
                />
              </div>

              <div className="mt-6">
                <BiasDistribution article={article} />
              </div>

              <div className="mt-10 flex flex-col gap-6 text-body-lg sm:text-[1.125rem] sm:leading-[1.55]">
                {article.raw_text.split("\n\n").map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </article>

            <aside
              aria-label="Article analysis"
              className="flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1"
            >
              <BiasAnalysisCard article={article} />
              <AiSummaryCard article={article} />
              <FramingDetailsCard article={article} />
            </aside>

            <RelatedArticles
              articles={getSampleRelatedArticles(article.id)}
              className="self-start lg:col-start-1"
            />
          </div>

          <NewsletterBanner className="mt-8" />
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}
