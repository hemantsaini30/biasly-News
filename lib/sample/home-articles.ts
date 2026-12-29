import type { NewsCardArticle } from "@/components/news/news-card";

// SAMPLE DATA, not real news. Source names, dates and analysis values are made
// up, and the headlines and photos come from a design mockup. Replace with
// Supabase queries before deploying.

type Row = [
  title: string,
  source: string,
  published: string,
  sentiment: NewsCardArticle["sentiment_label"],
  bias: NewsCardArticle["bias_label"],
  left: number,
  center: number,
  right: number,
  confidence: number,
];

const rows: Row[] = [
  ["Trump Sends Iran Revised Peace Proposal With Tougher Terms: Report", "Sample Wire", "2026-12-29", "neutral", "right", 20, 31, 49, 0.78],
  ["Researchers Make Case for Grapes as a ‘Superfood’ After Review of Health Evidence", "Example Times", "2026-12-29", "positive", "mixed", 18, 42, 40, 0.71],
  ["CERN Finds High-Significance Hint of Physics Beyond Standard Model", "Demo Ledger", "2026-12-29", "positive", "center", 16, 62, 22, 0.86],
  ["Indigenous Leader Brooklyn Rivera Dies in Nicaragua After Nearly 3 Years of Detention", "Placeholder Post", "2026-12-28", "negative", "left", 54, 28, 18, 0.74],
  ["UN Security Council to Hold Emergency Meeting as Israel Pushes Deeper into Lebanon", "Sample Wire", "2026-12-28", "negative", "right", 22, 35, 43, 0.64],
  ["Oil Prices Dip as OPEC+ Considers Output Increase Amid Weak Demand", "Demo Ledger", "2026-12-28", "neutral", "center", 22, 50, 28, 0.82],
  ["SpaceX Launches Starship Test Flight in Milestone for Mars Program", "Example Times", "2026-12-27", "positive", "mixed", 12, 45, 43, 0.69],
  ["Apple Unveils AI-Powered Features Across iPhone, iPad and Mac", "Placeholder Post", "2026-12-27", "positive", "mixed", 15, 40, 45, 0.66],
  ["2025 on Track to Be Among Top 3 Hottest Years, EU Climate Service Says", "Sample Wire", "2026-12-27", "negative", "unclear", 33, 34, 33, 0.38],
  ["Fed Holds Rates Steady, Signals Caution on Inflation and Growth Outlook", "Demo Ledger", "2026-12-26", "neutral", "center", 29, 45, 26, 0.8],
  ["Real Madrid Win Champions League After Comeback Victory in Final", "Example Times", "2026-12-26", "positive", "right", 10, 20, 70, 0.57],
  ["Wildfires Force Thousands to Evacuate Across Western Canada", "Placeholder Post", "2026-12-26", "negative", "mixed", 27, 33, 40, 0.61],
];

export const sampleHomeArticles: NewsCardArticle[] = rows.map(
  (
    [title, source, published, sentiment, bias, left, center, right, confidence],
    index,
  ) => {
    const number = String(index + 1).padStart(2, "0");

    return {
      id: `sample-${number}`,
      title,
      source_name: source,
      image_url: `/sample/story-${number}.jpg`,
      published_at: `${published}T12:00:00Z`,
      sentiment_label: sentiment,
      bias_label: bias,
      left_percentage: left,
      center_percentage: center,
      right_percentage: right,
      confidence,
    };
  },
);
