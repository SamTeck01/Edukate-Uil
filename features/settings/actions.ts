"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { deletionSchema, settingSchema, type SettingInput } from "./schemas";

type Result = { ok: true } | { ok: false; error: string };

async function ctx() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Saves one notification preference (creates the row on first change). */
export async function saveSetting(input: SettingInput): Promise<Result> {
  const parsed = settingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That setting isn’t valid." };
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("user_settings").upsert(
    { user_id: user.id, ...({ [parsed.data.key]: parsed.data.value } as Partial<Record<typeof parsed.data.key, boolean>>), updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  return error ? { ok: false, error: "We couldn’t save that. Please try again." } : { ok: true };
}

/** Records a deletion request for staff to process. Nothing is deleted immediately. */
export async function requestDeletion(confirmation: string): Promise<Result> {
  const parsed = deletionSchema.safeParse({ confirmation });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Type DELETE to confirm" };
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("deletion_requests").upsert({ user_id: user.id, status: "pending" }, { onConflict: "user_id", ignoreDuplicates: true });
  return error ? { ok: false, error: "We couldn’t send your request. Please try again." } : { ok: true };
}

/** Sets (1–30) or clears (null) the weekly materials goal. */
export async function saveGoal(goal: number | null): Promise<Result> {
  const parsed = z.number().int().min(1).max(30).nullable().safeParse(goal);
  if (!parsed.success) return { ok: false, error: "Enter a whole number from 1 to 30." };
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, weekly_goal: parsed.data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "We couldn’t save your goal. Please try again." };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function cancelDeletion(): Promise<Result> {
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("deletion_requests").delete().eq("user_id", user.id).eq("status", "pending");
  return error ? { ok: false, error: "We couldn’t cancel the request. Please try again." } : { ok: true };
}
