import { z } from "zod";

export const LEVELS = [100, 200, 300, 400, 500] as const;

/** Shared by the form (client) and the server action. Schedule is entered in Africa/Lagos time (UTC+1, no DST). */
export const announcementSchema = z.object({
  title: z.string().trim().min(3, "Add a title (3+ characters).").max(120, "Keep the title under 120 characters."),
  body: z.string().trim().min(3, "Add a message (3+ characters).").max(1000, "Keep the message under 1000 characters."),
  audience: z.enum(["all", "department", "level"]),
  departmentId: z.string().uuid().nullable().optional(),
  level: z.number().int().refine((n) => (LEVELS as readonly number[]).includes(n), "Pick a level.").nullable().optional(),
  scheduledLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a valid date and time.").nullable().optional(),
}).superRefine((v, ctx) => {
  if (v.audience === "department" && !v.departmentId) ctx.addIssue({ code: "custom", path: ["departmentId"], message: "Choose a department." });
  if (v.audience === "level" && !v.level) ctx.addIssue({ code: "custom", path: ["level"], message: "Choose a level." });
});
export type AnnouncementInput = z.infer<typeof announcementSchema>;

/** "2026-12-01T09:00" typed in Lagos time → ISO instant. */
export const lagosToIso = (local: string) => new Date(`${local}:00+01:00`).toISOString();
