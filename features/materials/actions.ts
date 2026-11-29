"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/features/activity/log";
import { REPORT_REASONS } from "./labels";

const uuid = z.string().uuid();

async function ctx() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Called when the viewer opens / changes page. Never downgrades a completed material. */
export async function recordProgress(materialId: string, page: number) {
  const id = uuid.safeParse(materialId); const p = z.number().int().min(1).max(10000).safeParse(page);
  if (!id.success || !p.success) return;
  const { supabase, user } = await ctx(); if (!user) return;
  const { data: existing } = await supabase.from("material_progress").select("status").eq("student_id", user.id).eq("material_id", id.data).maybeSingle();
  const status = existing?.status === "completed" ? "completed" : p.data > 1 ? "in_progress" : existing?.status ?? "opened";
  if (!existing) void logActivity(supabase, user.id, "material_opened", id.data);
  await supabase.from("material_progress").upsert(
    { student_id: user.id, material_id: id.data, last_page: p.data, last_accessed_at: new Date().toISOString(), status },
    { onConflict: "student_id,material_id" },
  );
}

export async function setCompleted(materialId: string, done: boolean): Promise<{ ok: boolean }> {
  const id = uuid.safeParse(materialId); if (!id.success) return { ok: false };
  const { supabase, user } = await ctx(); if (!user) return { ok: false };
  const { data: prev } = await supabase.from("material_progress").select("status").eq("student_id", user.id).eq("material_id", id.data).maybeSingle();
  const { error } = await supabase.from("material_progress").upsert(
    { student_id: user.id, material_id: id.data, status: done ? "completed" : "in_progress", completed_at: done ? new Date().toISOString() : null, last_accessed_at: new Date().toISOString() },
    { onConflict: "student_id,material_id" },
  );
  if (!error && done && prev?.status !== "completed") await logActivity(supabase, user.id, "material_completed", id.data);
  revalidatePath("/dashboard"); revalidatePath("/my-learning");
  return { ok: !error };
}

/** One vote per student per material — the table's primary key makes repeats impossible. */
export async function setUseful(materialId: string, useful: boolean): Promise<{ ok: boolean; count?: number }> {
  const id = uuid.safeParse(materialId); if (!id.success) return { ok: false };
  const { supabase, user } = await ctx(); if (!user) return { ok: false };
  const { error } = useful
    ? await supabase.from("material_votes").upsert({ material_id: id.data, student_id: user.id }, { onConflict: "material_id,student_id", ignoreDuplicates: true })
    : await supabase.from("material_votes").delete().eq("material_id", id.data).eq("student_id", user.id);
  if (error) return { ok: false };
  const { data } = await supabase.from("materials").select("useful_count").eq("id", id.data).single();
  return { ok: true, count: data?.useful_count };
}

const reportSchema = z.object({
  materialId: uuid,
  reason: z.enum(REPORT_REASONS, { message: "Choose a reason" }),
  details: z.string().trim().max(1000, "Keep it under 1000 characters").optional(),
});

export async function reportMaterial(input: z.input<typeof reportSchema>): Promise<{ ok: boolean; error?: string }> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const { supabase, user } = await ctx(); if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("material_reports").insert({ material_id: parsed.data.materialId, reporter_id: user.id, reason: parsed.data.reason, details: parsed.data.details || null });
  return error ? { ok: false, error: "We couldn’t send your report. Please try again." } : { ok: true };
}
