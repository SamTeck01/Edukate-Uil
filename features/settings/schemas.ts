import { z } from "zod";

export const NOTIFICATION_KEYS = ["notify_upload_updates", "notify_new_materials", "notify_exam", "notify_flashcards", "notify_daily"] as const;

export const settingSchema = z.object({
  key: z.enum(NOTIFICATION_KEYS),
  value: z.boolean(),
});
export type SettingInput = z.input<typeof settingSchema>;

export const deletionSchema = z.object({
  confirmation: z.string().trim().refine((v) => v === "DELETE", "Type DELETE to confirm"),
});
