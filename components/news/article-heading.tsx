import { Bookmark, Ellipsis, Share2 } from "lucide-react";
import type { ReactNode } from "react";
import { capitalize, formatDate, formatReadTime } from "@/lib/news/format";
import type { ArticleDetail } from "@/lib/news/types";

const action =
  "inline-flex min-h-8 cursor-pointer items-center gap-3 rounded-sm font-medium hover:text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

function BylineItem({ children }: { children: ReactNode }) {
  return <li className="border-l pl-3 first:border-l-0 first:pl-0">{children}</li>;
}

export function ArticleHeading({ article }: { article: ArticleDetail }) {
  return (
    <header>
      <p className="text-body">
        {article.source_name}
        {" · "}AI-estimated: {capitalize(article.bias_label)}
      </p>
      <h1 className="mt-2 max-w-180 text-[1.75rem] leading-[1.3] font-bold sm:text-[2.25rem]">
        {article.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-body">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
          <BylineItem>
            <span className="font-semibold text-foreground">
              {article.source_name}
            </span>
          </BylineItem>
          <BylineItem>
            <time dateTime={article.published_at}>
              {formatDate(article.published_at)}
            </time>
          </BylineItem>
          <BylineItem>{formatReadTime(article.raw_text)}</BylineItem>
        </ul>

        {/* These actions have no behavior yet. */}
        <div className="flex items-center gap-6">
          <button type="button" className={action}>
            Save
            <Bookmark aria-hidden className="size-5" />
          </button>
          <button type="button" className={action}>
            Share
            <Share2 aria-hidden className="size-5" />
          </button>
          <span aria-hidden className="h-5 w-px bg-border" />
          <button type="button" aria-label="More actions" className={action}>
            <Ellipsis aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
