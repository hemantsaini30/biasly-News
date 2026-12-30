import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AiSummaryCard } from "@/components/news/ai-summary-card";
import { ArticleBody } from "@/components/news/article-body";
import { ArticleHeading } from "@/components/news/article-heading";
import {
  ArticleSkeleton,
  articleGridClass,
} from "@/components/news/article-skeleton";
import { BiasAnalysisCard } from "@/components/news/bias-analysis-card";
import { BiasDistribution } from "@/components/news/bias-distribution";
import { FramingDetailsCard } from "@/components/news/framing-details-card";
import { LoadErrorBoundary } from "@/components/news/load-error";
import { NewsletterBanner } from "@/components/news/newsletter-banner";
import { RelatedArticles } from "@/components/news/related-articles";
import { Container } from "@/components/ui/container";
import {
  getArticleById,
  getArticleTitle,
  getRelatedArticles,
} from "@/lib/supabase/queries/articles";

const getTitle = cache(getArticleTitle);

/** Longer article bodies start collapsed. */
const COLLAPSE_AFTER_CHARS = 1800;

export async function generateMetadata({
  params,
}: PageProps<"/news/[id]">): Promise<Metadata> {
  const { id } = await params;
  // A failed title must not replace the page; the body reports the problem.
  const title = await getTitle(id).catch((error: unknown) => {
    console.error(error);
    return null;
  });

  return title ? { title: `${title} | biasly News` } : {};
}

// Reading the session and `params` stays below <Suspense>, so every article link
// can share one prefetched shell.
export default function NewsDetailsPage({ params }: PageProps<"/news/[id]">) {
  return (
    <>
      <SiteHeader showTopics={false} isHome={false} />

      <main className="flex-1">
        <Container className="pt-6 pb-8 lg:pt-10">
          <LoadErrorBoundary>
            <Suspense fallback={<ArticleSkeleton />}>
              <ArticleContent params={params} />
            </Suspense>
          </LoadErrorBoundary>

          <NewsletterBanner className="mt-8" />
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}

async function ArticleContent({
  params,
}: Pick<PageProps<"/news/[id]">, "params">) {
  // Signed-out visitors are sent to sign-in before any article data is read.
  await auth.protect();

  const { id } = await params;
  const result = await getArticleById(id);
  if (!result) notFound();
  const { article, embedding } = result;

  // DOM order is the small-screen order: article, sidebar, related stories.
  return (
    <div className={articleGridClass}>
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

        <div className="mt-10">
          {/* Keyed so that another article starts collapsed again. */}
          <ArticleBody
            key={article.id}
            collapsible={article.raw_text.length > COLLAPSE_AFTER_CHARS}
          >
            {article.raw_text.split("\n\n").map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </ArticleBody>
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

      {embedding && (
        <Suspense fallback={null}>
          <RelatedStories articleId={article.id} embedding={embedding} />
        </Suspense>
      )}
    </div>
  );
}

/** A failure here hides the section and leaves the article readable. */
async function RelatedStories({
  articleId,
  embedding,
}: {
  articleId: string;
  embedding: string;
}) {
  const related = await getRelatedArticles(articleId, embedding).catch(
    (error: unknown) => {
      console.error(error);
      return [];
    },
  );

  return <RelatedArticles articles={related} className="lg:col-start-1" />;
}
