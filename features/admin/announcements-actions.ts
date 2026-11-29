"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { announcementSchema, lagosToIso } from "./announcements-schema";

export type AnnounceResult = { ok: true; sent: boolean; recipients: number } | { ok: false; error: string };

export async function createAnnouncement(input: unknown): Promise<AnnounceResult> {
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  let when: string | null = null;
  if (v.scheduledLocal) {
    const d = new Date(`${v.scheduledLocal}:00+01:00`);
    if (Number.isNaN(d.getTime())) return { ok: false, error: "Pick a valid date and time." };
    when = lagosToIso(v.scheduledLocal);
  }
  const { data, error } = await supabase.rpc("create_announcement", {
    p_title: v.title, p_body: v.body, p_audience: v.audience,
    p_department: v.audience === "department" ? v.departmentId ?? null : null,
    p_level: v.audience === "level" ? v.level ?? null : null, p_scheduled: when,
  });
  if (error || !data) return { ok: false, error: "Couldn’t send the announcement. Please try again." };
  const r = data as unknown as { sent: boolean; recipients: number };
  revalidatePath("/admin/announcements");
  return { ok: true, sent: r.sent, recipients: r.recipients };
}

export async function archiveAnnouncement(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const uuid = z.string().uuid().safeParse(id);
  if (!uuid.success) return { ok: false, error: "That request wasn’t valid." };
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return { ok: false, error: "You don’t have permission to do that." };
  const { error } = await supabase.rpc("archive_announcement", { p_id: uuid.data });
  if (error) return { ok: false, error: error.message.includes("not_found") ? "Already archived." : "Couldn’t archive that announcement." };
  revalidatePath("/admin/announcements");
  return { ok: true };
}
