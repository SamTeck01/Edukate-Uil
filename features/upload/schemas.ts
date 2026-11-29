import { z } from "zod";
import { Constants } from "@/lib/supabase/types";

export const UPLOAD_TYPES = ["application/pdf"] as const;
export const UPLOAD_MAX_BYTES = 25 * 1024 * 1024; // 25 MB (ARCHITECTURE open question 2: PDF only, 25 MB for v1)
export const UPLOAD_LIMITS_TEXT = "PDF only · up to 25 MB";

export function fileProblem(file: { name: string; type: string; size: number }): string | null {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Only PDF files can be uploaded. Export or scan your document as a PDF and try again.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > UPLOAD_MAX_BYTES) return `That file is ${(file.size / 1048576).toFixed(1)} MB — the limit is 25 MB. Try compressing the PDF.`;
  return null;
}

export const metadataSchema = z.object({
  title: z.string("Enter a title").trim().min(3, "Enter a title of at least 3 characters").max(140, "Keep the title under 140 characters"),
  courseId: z.string("Choose the course").uuid("Choose the course"),
  materialType: z.enum(Constants.public.Enums.material_type, { message: "Choose the material type" }),
  academicSession: z.string().regex(/^\d{4}\/\d{4}$/, "Use the format 2025/2026").optional().or(z.literal("")),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters").optional().or(z.literal("")),
  downloadAllowed: z.boolean().default(true),
});
export type Metadata = z.infer<typeof metadataSchema>;

export const uploadKeySchema = z.string().regex(/^uploads\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/);
export const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/);
