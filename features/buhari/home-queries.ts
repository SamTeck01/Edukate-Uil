import "server-only";
import { createClient } from "@/lib/supabase/server";

export type RecentMaterial = { id: string; title: string; code: string };
export type RecentChat = RecentMaterial & { updatedAt: string };

/** Recent materials (progress) and recent chats for the signed-in student; RLS limits both to own rows. */
export async function getBuhariHome(userId: string) {
  const supabase = await createClient();
  const [prog, chats] = await Promise.all([
    supabase.from("material_progress").select("material_id, materials(id, title, status, courses(code))")
      .eq("student_id", userId).order("last_accessed_at", { ascending: false }).limit(6),
    supabase.from("chat_sessions").select("material_id, updated_at").eq("student_id", userId).order("updated_at", { ascending: false }).limit(12),
  ]);
  if (prog.error || chats.error) throw new Error("Could not load Buhari");

  const recent: RecentMaterial[] = (prog.data ?? []).flatMap((p) =>
    p.materials && p.materials.status === "approved" ? [{ id: p.materials.id, title: p.materials.title, code: p.materials.courses?.code ?? "" }] : []);

  const seen = new Set<string>();
  const latest = (chats.data ?? []).filter((c) => (seen.has(c.material_id) ? false : (seen.add(c.material_id), true))).slice(0, 4);
  let chatRows: RecentChat[] = [];
  if (latest.length) {
    const { data, error } = await supabase.from("materials").select("id, title, status, courses(code)").in("id", latest.map((c) => c.material_id));
    if (error) throw new Error("Could not load Buhari");
    const byId = new Map((data ?? []).map((m) => [m.id, m]));
    chatRows = latest.flatMap((c) => {
      const m = byId.get(c.material_id);
      return m && m.status === "approved" ? [{ id: m.id, title: m.title, code: m.courses?.code ?? "", updatedAt: c.updated_at }] : [];
    });
  }
  // Something to start with even before the student has opened anything: newest materials in their courses, else newest overall.
  let suggested: RecentMaterial[] = [];
  if (!recent.length) {
    const { data: mine } = await supabase.from("student_courses").select("course_id").eq("student_id", userId);
    let q = supabase.from("materials").select("id, title, courses(code)").eq("status", "approved").is("deleted_at", null).eq("ingest_status", "ready");
    if (mine?.length) q = q.in("course_id", mine.map((m) => m.course_id));
    const { data } = await q.order("created_at", { ascending: false }).limit(4);
    suggested = (data ?? []).map((m) => ({ id: m.id, title: m.title, code: m.courses?.code ?? "" }));
  }
  return { recent, chats: chatRows, suggested };
}
