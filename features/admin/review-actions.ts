"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { ingestMaterial } from "@/lib/ai/ingest";
import { reviewSchema } from "./review-schema";

export type ReviewResult = { ok: true } | { ok: false; error: string; field?: string };

/** Approve / request correction / reject. Staff role is re-checked here AND inside the SQL function (RLS + is_staff()). */
export async function reviewMaterial(input: unknown): Promise<ReviewResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: i.message, field: String(i.path[0] ?? "") };
  }
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to review uploads." };
  const v = parsed.data;
  const { error } = await supabase.rpc("review_material", {
    p_material: v.id, p_decision: v.decision, p_note: v.note || null, p_verified: v.decision === "approve" && v.verified,
    p_title: v.title, p_course: v.courseId, p_type: v.materialType, p_session: v.academicSession || null,
  });
  if (error) {
    if (error.message.includes("already_reviewed")) return { ok: false, error: "Someone else already reviewed this upload." };
    if (error.message.includes("note_required")) return { ok: false, error: "A note is required.", field: "note" };
    return { ok: false, error: "Couldn’t save that decision. Please try again." };
  }
  revalidatePath("/admin/review");
  revalidatePath("/library");
  // Index for Buhari after the response is sent, so the reviewer is never blocked.
  if (v.decision === "approve") after(() => ingestMaterial(supabase, v.id).then(() => undefined, () => undefined));
  return { ok: true };
}

export type Duplicate = { id: string; title: string; status: string; similarity: number };

/** Possible duplicates of a queued upload (same course + type, similar title). */
export async function findDuplicates(id: string): Promise<Duplicate[]> {
  const uuid = z.string().uuid().safeParse(id);
  const { supabase, profile } = await getStaff();
  if (!uuid.success || !profile) return [];
  const { data: m } = await supabase.from("materials").select("course_id, material_type, title").eq("id", uuid.data).maybeSingle();
  if (!m) return [];
  const { data } = await supabase.rpc("find_similar_materials", { p_course: m.course_id, p_type: m.material_type, p_title: m.title });
  return (data ?? []).filter((d) => d.id !== uuid.data).map((d) => ({ id: d.id, title: d.title, status: d.status, similarity: d.similarity }));
}
