import { z } from "zod";

/** Below this the model is guessing, so the only honest label is `unclear`. */
const MIN_LABEL_CONFIDENCE = 0.4;

const percentage = z.int().min(0).max(100);
const text = z.string().trim().min(1);

export const analysisSchema = z
  .object({
    summary: z
      .array(text)
      .min(3)
      .max(4)
      .describe("3 to 4 short, neutral points about what the article reports"),
    sentimentScore: z
      .number()
      .min(-1)
      .max(1)
      .describe("Tone of the article, from -1 (negative) to 1 (positive)"),
    politicalFramingLabel: z.enum([
      "left",
      "center",
      "right",
      "mixed",
      "unclear",
    ]),
    leftPercentage: percentage,
    centerPercentage: percentage,
    rightPercentage: percentage,
    confidence: z.number().min(0).max(1),
    framingNotes: text.describe(
      "2 to 4 sentences citing evidence from the article text",
    ),
    loadedTerms: z
      .array(text)
      .max(10)
      .describe("Emotive or slanted words, copied exactly from the article"),
  })
  .superRefine((analysis, context) => {
    const percentages = {
      left: analysis.leftPercentage,
      center: analysis.centerPercentage,
      right: analysis.rightPercentage,
    };
    const label = analysis.politicalFramingLabel;
    const values = Object.values(percentages);

    if (values.reduce((total, value) => total + value, 0) !== 100) {
      context.addIssue({
        code: "custom",
        message: "The three percentages must add up to 100",
      });
    }
    if (analysis.confidence < MIN_LABEL_CONFIDENCE && label !== "unclear") {
      context.addIssue({
        code: "custom",
        message: "Low confidence requires the label `unclear`",
      });
    }
    if (
      label !== "mixed" &&
      label !== "unclear" &&
      percentages[label] < Math.max(...values)
    ) {
      context.addIssue({
        code: "custom",
        message: "The label must match the strongest percentage",
      });
    }
  });

export type Analysis = z.infer<typeof analysisSchema>;
