import { Info } from "lucide-react";
import { BiasMeter } from "@/components/news/bias-meter";
import { formatConfidence } from "@/lib/news/format";
import type { ArticleDetail } from "@/lib/news/types";

export function BiasDistribution({ article }: { article: ArticleDetail }) {
  return (
    <section
      aria-labelledby="bias-distribution"
      className="rounded-md border px-5 py-5"
    >
      <h2
        id="bias-distribution"
        className="flex items-center gap-2.5 text-body-lg font-bold"
      >
        Bias Distribution
        <Info aria-hidden className="size-4.5" />
      </h2>
      <BiasMeter
        size="lg"
        className="mt-4"
        left={article.left_percentage}
        center={article.center_percentage}
        right={article.right_percentage}
      />
      <p className="mt-4 text-body-sm font-semibold">
        AI-estimated
        {article.confidence !== null &&
          ` · ${formatConfidence(article.confidence)}`}
      </p>
    </section>
  );
}
