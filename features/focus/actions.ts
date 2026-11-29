"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/features/activity/log";

type Result = { ok: true } | { ok: false; error: string };

const sessionSchema = z.object({
  startedAt: z.number().int().positive(),
  minutes: z.number().int().min(1).max(600),
  completed: z.boolean(),
  materialId: z.string().uuid().nullable(),
});
export type FocusSessionInput = z.input<typeof sessionSchema>;

export async function saveFocusSession(input: FocusSessionInput): Promise<Result> {
  const p = sessionSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "That session isn’t valid." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { data, error } = await supabase.from("focus_sessions").insert({
    student_id: user.id, material_id: p.data.materialId, started_at: new Date(p.data.startedAt).toISOString(), minutes: p.data.minutes, completed: p.data.completed,
  }).select("id").single();
  if (error) return { ok: false, error: "We couldn’t save your session. Please try again." };
  if (p.data.completed) await logActivity(supabase, user.id, "focus_completed", p.data.materialId, { minutes: p.data.minutes, session_id: data.id });
  return { ok: true };
}

export async function setFocusMinutes(minutes: number): Promise<Result> {
  const p = z.union([z.literal(15), z.literal(25), z.literal(45)]).safeParse(minutes);
  if (!p.success) return { ok: false, error: "Choose 15, 25 or 45 minutes." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, focus_minutes: p.data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  return error ? { ok: false, error: "We couldn’t save that. Please try again." } : { ok: true };
}
