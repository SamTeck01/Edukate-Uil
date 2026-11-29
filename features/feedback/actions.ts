"use server";
import { createClient } from "@/lib/supabase/server";
import { feedbackSchema, type FeedbackInput } from "./schemas";

export type FeedbackResult = { ok: true } | { ok: false; fieldErrors?: Record<string, string>; error?: string };

export async function submitFeedback(input: FeedbackInput): Promise<FeedbackResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };

  // Simple spam guard: at most 10 submissions an hour.
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await supabase.from("feedback").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= 10) return { ok: false, error: "You’ve sent a lot of feedback just now. Please try again later." };

  const { materialId, category, message } = parsed.data;
  const { error } = await supabase.from("feedback").insert({
    user_id: user.id, category, message, material_id: materialId || null, page: materialId ? `/materials/${materialId}` : "/feedback",
  });
  return error ? { ok: false, error: "We couldn’t send your feedback. Please try again." } : { ok: true };
}
