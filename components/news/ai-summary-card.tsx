import { SideCard } from "@/components/news/side-card";
import { Button } from "@/components/ui/button";
import { formatDate, formatReadTime } from "@/lib/news/format";
import type { ArticleDetail } from "@/lib/news/types";

export function AiSummaryCard({ article }: { article: ArticleDetail }) {
  const points = article.summary.split("\n").filter((line) => line.trim());

  return (
    <SideCard title="AI Summary">
      <p className="mt-3 text-body-sm text-muted-foreground">
        Generated{" "}
        <time dateTime={article.analyzed_at}>
          {formatDate(article.analyzed_at)}
        </time>
        {" · "}
        {formatReadTime(article.summary)}
      </p>

      <ul className="mt-4 flex list-disc flex-col gap-5 pl-4.5 text-body leading-[1.625rem]">
        {points.map((point, index) => (
          <li key={index} className="pl-1">
            {point}
          </li>
        ))}
      </ul>

      <p className="mt-6 text-body-sm text-muted-foreground">
        {article.disclaimer}
      </p>
      {/* No behavior yet. */}
      <Button variant="outline" className="mt-3 h-9">
        Provide Feedback
      </Button>
    </SideCard>
  );
}
