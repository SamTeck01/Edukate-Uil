import { z } from "zod";

export const FEEDBACK_CATEGORIES = [
  { value: "website_issue", label: "Website issue" },
  { value: "incorrect_material", label: "Incorrect material" },
  { value: "broken_document", label: "Broken document" },
  { value: "ai_response", label: "Buhari gave a wrong answer" },
  { value: "feature_suggestion", label: "Feature suggestion" },
  { value: "other", label: "Something else" },
] as const;

export const feedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES.map((c) => c.value) as [string, ...string[]], { message: "Choose what this is about" }),
  message: z.string().trim().min(5, "Tell us a little more (at least 5 characters)").max(2000, "Keep it under 2000 characters"),
  materialId: z.string().uuid().optional().or(z.literal("")),
});
export type FeedbackInput = z.input<typeof feedbackSchema>;
