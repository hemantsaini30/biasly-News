import { SideCard, SideRow } from "@/components/news/side-card";
import { capitalize } from "@/lib/news/format";
import type { ArticleDetail } from "@/lib/news/types";

const scoreFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

export function FramingDetailsCard({ article }: { article: ArticleDetail }) {
  return (
    <SideCard title="Framing Details">
      <dl className="mt-4 border-t">
        <SideRow label="Sentiment">
          <span>{capitalize(article.sentiment_label)}</span>
          <span className="text-muted-foreground">
            Score {scoreFormat.format(article.sentiment_score)}
          </span>
        </SideRow>
      </dl>

      <h3 className="mt-5 text-body font-semibold">Framing notes</h3>
      <p className="mt-2 text-body">{article.framing_notes}</p>

      {article.loaded_terms.length > 0 && (
        <>
          <h3 className="mt-5 text-body font-semibold">Loaded terms</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {article.loaded_terms.map((term) => (
              <li
                key={term}
                className="rounded-sm bg-chip px-2.5 py-1 text-body-sm"
              >
                {term}
              </li>
            ))}
          </ul>
        </>
      )}
    </SideCard>
  );
}
