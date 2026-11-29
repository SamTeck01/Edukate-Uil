import { z } from "zod";
import { metadataSchema } from "@/features/upload/schemas";

export const libraryEditSchema = metadataSchema.omit({ downloadAllowed: true }).extend({ id: z.string().uuid() });
export const PAGE_SIZE = 20;
