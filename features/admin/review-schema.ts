import { z } from "zod";
import { Constants } from "@/lib/supabase/types";

export const reviewSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approve", "correction", "reject"]),
  note: z.string().trim().max(1000, "Keep the note under 1000 characters").optional().or(z.literal("")),
  verified: z.boolean().default(false),
  title: z.string().trim().min(3, "Enter a title of at least 3 characters").max(140, "Keep the title under 140 characters"),
  courseId: z.string().uuid("Choose the course"),
  materialType: z.enum(Constants.public.Enums.material_type),
  academicSession: z.string().regex(/^\d{4}\/\d{4}$/, "Use the format 2025/2026").optional().or(z.literal("")),
}).superRefine((v, ctx) => {
  if (v.decision !== "approve" && !v.note?.trim()) {
    ctx.addIssue({ code: "custom", path: ["note"], message: v.decision === "reject" ? "Give a reason — the student will see it." : "Add a note saying what to correct." });
  }
});
export type ReviewInput = z.input<typeof reviewSchema>;
