import type { ArticleDetail, RelatedArticle } from "@/lib/news/types";
import { sampleHomeArticles } from "@/lib/sample/home-articles";

// SAMPLE DATA, not real news or real AI output. The body and analysis text are
// made up to fill the layout. Replace with Supabase queries before deploying.

const MAX_RELATED = 5;

type Analysis = Pick<
  ArticleDetail,
  | "raw_text"
  | "summary"
  | "sentiment_score"
  | "framing_notes"
  | "loaded_terms"
  | "disclaimer"
>;

const disclaimer = "AI summaries can make mistakes.";

const leadAnalysis: Analysis = {
  raw_text: [
    "The Trump administration has sent Iran a revised nuclear deal proposal that includes tougher terms on uranium enrichment and stronger verification measures, according to a report published Saturday.",
    "The new proposal, delivered through intermediaries in Oman, requires Iran to halt all uranium enrichment on its soil and ship its stockpile of enriched uranium out of the country. It also demands unrestricted access for international inspectors to all Iranian nuclear facilities, including military sites.",
    "A senior administration official described the offer as close to final. The official said the White House wants an agreement but will not accept one it considers weak or risky for the United States and its allies.",
    "Iran has not yet officially responded to the proposal. Its foreign ministry has previously said that any deal must respect the country's right to peaceful nuclear energy and include the lifting of U.S. sanctions.",
    "The revised proposal comes after several rounds of indirect talks between U.S. and Iranian officials failed to produce a breakthrough. The administration has warned that if diplomacy fails, it is prepared to take other action to prevent Iran from obtaining a nuclear weapon.",
    "European allies have urged both sides to continue negotiations, arguing that diplomacy is still the best path forward and that a collapse of the talks would raise the risk of a wider conflict.",
    "Israel, which has long opposed the 2015 nuclear deal with Iran, welcomed the administration's tougher stance and said stricter limits were overdue.",
    "The fate of the proposal now rests with Iran, as global attention remains focused on whether a new nuclear agreement can be reached or whether tensions will escalate further.",
  ].join("\n\n"),
  summary: [
    "The Trump administration has sent Iran a revised nuclear deal proposal with tougher terms, including a complete halt to uranium enrichment and the removal of enriched uranium stockpiles.",
    "The proposal also demands unrestricted inspector access to all nuclear sites, including military facilities.",
    "Iran has not responded officially but has said any deal must respect its right to peaceful nuclear energy and include sanctions relief.",
    "The U.S. warns it is prepared to take other action if diplomacy fails, while European allies urge continued negotiations.",
    "Israel supports the tougher stance, saying stricter limits on Iran's nuclear program were overdue.",
  ].join("\n"),
  sentiment_score: -0.08,
  framing_notes:
    "The article leads with the administration's terms and gives its warnings more space than Iran's position. European calls for further talks appear late in the story.",
  loaded_terms: ["tougher terms", "weak", "risky", "escalate"],
  disclaimer,
};

const sentimentScores = { positive: 0.42, neutral: 0.02, negative: -0.47 };

const placeholderText = [
  "This is placeholder text for a sample story. It stands in for the article body until real articles are collected and stored.",
  "A stored article will show its cleaned text here, one paragraph at a time, with navigation, advertising and unrelated headlines removed.",
  "The panels beside the article show sample analysis values. They are not the result of any model call and say nothing about a real publication.",
].join("\n\n");

const placeholderAnalysis: Omit<Analysis, "sentiment_score"> = {
  raw_text: placeholderText,
  summary: [
    "This is a placeholder summary for a sample story.",
    "A stored analysis will list the main points of the article here.",
    "No model was called to produce this text.",
  ].join("\n"),
  framing_notes:
    "Placeholder note. A stored analysis will explain which wording and emphasis led to the framing estimate.",
  loaded_terms: ["sample term", "another sample term"],
  disclaimer,
};

export const sampleArticleIds = sampleHomeArticles.map((article) => article.id);

export function getSampleArticleDetail(id: string): ArticleDetail | null {
  const article = sampleHomeArticles.find((item) => item.id === id);
  if (!article) return null;

  const isLead = article.id === sampleHomeArticles[0].id;
  const analysis = isLead
    ? leadAnalysis
    : {
        ...placeholderAnalysis,
        sentiment_score: sentimentScores[article.sentiment_label],
      };

  return {
    ...article,
    ...analysis,
    image_url: isLead ? "/sample/story-01-hero.jpg" : article.image_url,
    analyzed_at: article.published_at,
  };
}

export function getSampleRelatedArticles(id: string): RelatedArticle[] {
  return sampleHomeArticles
    .filter((article) => article.id !== id)
    .slice(0, MAX_RELATED)
    .map((article) => ({
      ...article,
      raw_text:
        article.id === sampleHomeArticles[0].id
          ? leadAnalysis.raw_text
          : placeholderText,
    }));
}
