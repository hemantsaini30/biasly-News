import { Info } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type {
  BiasLabel,
  SentimentLabel,
} from "@/components/news/article-card";
import { BiasMeter } from "@/components/news/bias-meter";

/** Field names follow the `articles` and `article_analyses` columns. */
export type NewsCardArticle = {
  id: string;
  title: string;
  source_name: string;
  image_url: string;
  /** ISO 8601. */
  published_at: string;
  sentiment_label: SentimentLabel;
  bias_label: BiasLabel;
  left_percentage: number;
  center_percentage: number;
  right_percentage: number;
  /** 0 to 1. */
  confidence: number | null;
};

// A fixed time zone keeps the server output stable.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

type NewsCardProps = {
  article: NewsCardArticle;
  /** Set for cards visible without scrolling. */
  eager?: boolean;
};

export function NewsCard({ article, eager = false }: NewsCardProps) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-md border bg-surface transition-shadow hover:shadow-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-link">
      <div className="relative aspect-[295/165] w-full bg-secondary">
        {/* Source image hosts are not known yet, so skip optimization. */}
        <Image
          src={article.image_url}
          alt=""
          fill
          unoptimized
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className="object-cover"
        />
        <Info
          aria-hidden
          className="absolute top-3 right-3 size-5.5 rounded-full bg-primary/60 text-background"
        />
      </div>

      <div className="flex flex-1 flex-col px-4 pt-4 pb-3.5">
        <p className="text-body-sm leading-5">
          <span className="font-semibold">{article.source_name}</span>
          {" · "}
          <time dateTime={article.published_at}>
            {dateFormat.format(new Date(article.published_at))}
          </time>
        </p>
        <h2 className="mt-1.5 text-h3 leading-tight font-bold">
          {/*
            The ::after overlay makes the whole card clickable.
            No prefetch: the details page does not exist yet.
          */}
          <Link
            href={`/news/${article.id}`}
            prefetch={false}
            className="outline-none after:absolute after:inset-0"
          >
            {article.title}
          </Link>
        </h2>

        <div className="mt-auto pt-3">
          <BiasMeter
            compact
            size="sm"
            left={article.left_percentage}
            center={article.center_percentage}
            right={article.right_percentage}
          />
        </div>

        <p className="mt-5 text-body-sm leading-5">
          <span className="sr-only">Sentiment: </span>
          {capitalize(article.sentiment_label)}
          {" · "}AI-estimated: {capitalize(article.bias_label)}
          {article.confidence !== null && (
            <>
              {" · "}
              <span className="whitespace-nowrap">
                {Math.round(article.confidence * 100)}% confidence
              </span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
