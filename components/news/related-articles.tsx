import Image from "next/image";
import Link from "next/link";
import { formatDate, formatReadTime } from "@/lib/news/format";
import type { RelatedArticle } from "@/lib/news/types";
import { cn } from "@/lib/utils";

type RelatedArticlesProps = {
  articles: RelatedArticle[];
  className?: string;
};

export function RelatedArticles({ articles, className }: RelatedArticlesProps) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="related-stories"
      className={cn("border-t pt-6", className)}
    >
      <h2 id="related-stories" className="text-[1.125rem] font-bold">
        Related Stories
      </h2>
      <ul className="mt-4 grid gap-x-7 gap-y-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {articles.map((article) => (
          <li
            key={article.id}
            className="relative flex gap-4 rounded-sm has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-link"
          >
            <div className="relative h-25 w-29.5 shrink-0 overflow-hidden rounded-sm bg-secondary">
              {/* Source image hosts are not known yet, so skip optimization. */}
              <Image
                src={article.image_url}
                alt=""
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-body-sm leading-5 text-muted-foreground">
                {article.source_name}
              </p>
              <h3 className="mt-0.5 line-clamp-3 text-body-lg leading-snug font-bold">
                {/* The ::after overlay makes the whole row clickable. */}
                <Link
                  href={`/news/${article.id}`}
                  className="outline-none after:absolute after:inset-0"
                >
                  {article.title}
                </Link>
              </h3>
              <p className="mt-1 text-body-sm leading-5 text-muted-foreground">
                <time dateTime={article.published_at}>
                  {formatDate(article.published_at)}
                </time>
                {" · "}
                {formatReadTime(article.raw_text)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
