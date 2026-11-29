import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/types";

export type ActivityType = "material_opened" | "material_completed" | "quiz_submitted" | "flashcards_reviewed" | "upload_submitted" | "upload_approved" | "focus_completed";

/** Best-effort write of one feed event. Never throws and never blocks the caller's result. */
export async function logActivity(supabase: SupabaseClient<Database>, studentId: string, type: ActivityType, refId: string | null, meta: Json = {}) {
  try { await supabase.from("activity_events").insert({ student_id: studentId, type, ref_id: refId, meta }); } catch { /* ignore */ }
}
