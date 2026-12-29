import { SideCard, SideRow } from "@/components/news/side-card";
import { Button } from "@/components/ui/button";
import { capitalize, formatConfidence } from "@/lib/news/format";
import type { ArticleDetail } from "@/lib/news/types";
import { cn } from "@/lib/utils";

export function BiasAnalysisCard({ article }: { article: ArticleDetail }) {
  const rows = [
    {
      key: "left",
      value: article.left_percentage,
      valueClass: "text-bias-left",
      barClass: "bg-bias-left",
    },
    {
      key: "center",
      value: article.center_percentage,
      valueClass: "",
      barClass: "bg-chip",
    },
    {
      key: "right",
      value: article.right_percentage,
      valueClass: "",
      barClass: "bg-bias-right",
    },
  ] as const;

  // "mixed" and "unclear" have no single percentage to show.
  const lead = rows.find((row) => row.key === article.bias_label);
  const tone =
    article.bias_label === "left"
      ? "text-bias-left"
      : article.bias_label === "right"
        ? "text-bias-right"
        : "text-foreground";

  return (
    <SideCard title="Bias Analysis">
      <p className="mt-6 text-body font-semibold">Overall Bias</p>
      <p className={cn("mt-1 text-[1.875rem] leading-tight font-bold", tone)}>
        {capitalize(article.bias_label)}
        {lead && ` ${Math.round(lead.value)}%`}
      </p>
      {article.confidence !== null && (
        <p className={cn("mt-1 text-body", tone)}>
          {formatConfidence(article.confidence)}
        </p>
      )}

      <dl className="mt-4 border-t">
        {rows.map((row) => (
          <SideRow key={row.key} label={capitalize(row.key)}>
            <span className={row.valueClass}>{Math.round(row.value)}%</span>
            <span
              aria-hidden
              className="flex h-2.5 w-full max-w-43.5 justify-end bg-bias-center"
            >
              <span
                className={row.barClass}
                style={{ width: `${row.value}%` }}
              />
            </span>
          </SideRow>
        ))}
      </dl>

      <p className="mt-5 text-body">
        Estimated by AI from the text of this article only. It is not objective
        truth.
      </p>
      {/* No behavior yet. */}
      <Button variant="outline" className="mt-5 h-11 w-full text-body">
        How We Analyze Bias
      </Button>
    </SideCard>
  );
}
