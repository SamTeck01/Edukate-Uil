"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";

export type ActionResult = { ok: true } | { ok: false; error: string };

const resolveSchema = z.object({
  kind: z.enum(["material", "feedback"]),
  id: z.string().uuid(),
  note: z.string().trim().min(3, "Add a short note for the reporter (3+ characters).").max(500, "Keep the note under 500 characters."),
});

/** Resolve a report with a note: audit-logged and the reporter is notified, all inside resolve_report(). */
export async function resolveReport(input: unknown): Promise<ActionResult> {
  const parsed = resolveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  const { error } = await supabase.rpc("resolve_report", { p_kind: parsed.data.kind, p_id: parsed.data.id, p_note: parsed.data.note });
  if (error) {
    if (error.message.includes("already_resolved")) return { ok: false, error: "Someone already resolved this report." };
    return { ok: false, error: "Couldn’t resolve that report. Please try again." };
  }
  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  return { ok: true };
}

const suspendSchema = z.object({ userId: z.string().uuid(), suspend: z.boolean() });

export async function setSuspended(input: unknown): Promise<ActionResult> {
  const parsed = suspendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That request wasn’t valid." };
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  const { error } = await supabase.rpc("set_suspended", { p_user: parsed.data.userId, p_suspend: parsed.data.suspend });
  if (error) {
    if (error.message.includes("self")) return { ok: false, error: "You can’t suspend your own account." };
    if (error.code === "42501") return { ok: false, error: "Only admins can suspend staff accounts." };
    return { ok: false, error: "Couldn’t update that account. Please try again." };
  }
  revalidatePath("/admin/students");
  return { ok: true };
}

const roleSchema = z.object({ userId: z.string().uuid(), role: z.enum(["student", "moderator", "admin"]) });

/** Admin only — checked here (session role) and again in set_user_role(). */
export async function changeRole(input: unknown): Promise<ActionResult> {
  const parsed = roleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That request wasn’t valid." };
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  if (profile.role !== "admin") return { ok: false, error: "Only admins can change roles." };
  const { error } = await supabase.rpc("set_user_role", { p_user: parsed.data.userId, p_role: parsed.data.role });
  if (error) {
    if (error.message.includes("self")) return { ok: false, error: "You can’t change your own role." };
    return { ok: false, error: "Couldn’t change that role. Please try again." };
  }
  revalidatePath("/admin/students");
  return { ok: true };
}

/** Re-sends the sign-up confirmation email using the anon key (no service role). Only for unconfirmed accounts. */
export async function resendVerification(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ userId: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "That request wasn’t valid." };
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  const { data } = await supabase.rpc("admin_user_contact", { p_user: parsed.data.userId });
  const c = data?.[0];
  if (!c) return { ok: false, error: "Student not found." };
  if (c.confirmed) return { ok: false, error: "This email is already verified." };
  const { error } = await supabase.auth.resend({ type: "signup", email: c.email });
  if (error) return { ok: false, error: "Couldn’t send the email right now. Try again in a minute." };
  return { ok: true };
}
