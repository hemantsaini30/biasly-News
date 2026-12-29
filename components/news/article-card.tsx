import { Bookmark, Clock, Info } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BiasMeter } from "@/components/news/bias-meter";

export type SentimentLabel = "positive" | "neutral" | "negative";
export type BiasLabel = "left" | "center" | "right" | "mixed" | "unclear";

type ArticleCardProps = {
  href: string;
  title: string;
  sourceName: string;
  imageUrl: string;
  /** ISO 8601 date, used for the <time> element. */
  publishedAt: string;
  /** Preformatted on the server, e.g. "2h ago". */
  publishedLabel: string;
  summary: string;
  sentimentLabel: SentimentLabel;
  biasLabel: BiasLabel;
  leftPercentage: number;
  centerPercentage: number;
  rightPercentage: number;
  /** 0 to 1. */
  confidence?: number;
  readTimeLabel?: string;
};

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function ArticleCard({
  href,
  title,
  sourceName,
  imageUrl,
  publishedAt,
  publishedLabel,
  summary,
  sentimentLabel,
  biasLabel,
  leftPercentage,
  centerPercentage,
  rightPercentage,
  confidence,
  readTimeLabel,
}: ArticleCardProps) {
  return (
    <article className="relative flex flex-col gap-4 rounded-lg border bg-background p-4 transition-shadow hover:shadow-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-link sm:flex-row sm:gap-6 sm:p-5">
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-md bg-secondary sm:aspect-auto sm:min-h-48 sm:w-[38%]">
        {/* Source image hosts are not known yet, so skip optimization. */}
        <Image src={imageUrl} alt="" fill unoptimized className="object-cover" />
        <Info
          aria-hidden
          className="absolute top-3 right-3 size-5 text-background drop-shadow"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-caption font-medium">{sourceName}</p>
        <h3 className="text-h3">
          {/* The ::after overlay makes the whole card clickable. */}
          <Link href={href} className="outline-none after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-body-sm text-muted-foreground">
          {summary}
        </p>

        <ul className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
          <li>Sentiment: {capitalize(sentimentLabel)}</li>
          <li>AI-estimated framing: {capitalize(biasLabel)}</li>
          {confidence !== undefined && (
            <li>Confidence: {Math.round(confidence * 100)}%</li>
          )}
        </ul>

        <BiasMeter
          size="sm"
          left={leftPercentage}
          center={centerPercentage}
          right={rightPercentage}
        />

        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-1 pt-2 text-caption font-medium">
          <span className="inline-flex items-center gap-2">
            <Clock aria-hidden className="size-4" />
            <time dateTime={publishedAt}>{publishedLabel}</time>
          </span>
          {readTimeLabel && (
            <span className="inline-flex items-center gap-2">
              <Bookmark aria-hidden className="size-4" />
              {readTimeLabel}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
