import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BuhariMaterial } from "./buhari-material";

/** Server-loaded Buhari (summary + ask) for one material; used by the Buhari screen and the desktop side panel. */
export async function BuhariPanel({ materialId, userId, tab = "summary" }: { materialId: string; userId: string; tab?: "summary" | "ask" }) {
  const supabase = await createClient();
  const { data: m } = await supabase.from("materials").select("id, title, ingest_status, ingest_error").eq("id", materialId).maybeSingle();
  if (!m) return null;
  const [profile, sums, session] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase.from("ai_summaries").select("kind, content").eq("material_id", m.id),
    supabase.from("chat_sessions").select("id, mode").eq("student_id", userId).eq("material_id", m.id).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const msgs = session.data
    ? (await supabase.from("chat_messages").select("id, role, content, citations").eq("session_id", session.data.id).order("created_at")).data ?? []
    : [];
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await supabase.from("chat_messages").select("id", { count: "exact", head: true }).eq("student_id", userId).eq("role", "user").gte("created_at", since);
  const stored: Partial<Record<"summary" | "simple", string>> = Object.fromEntries((sums.data ?? []).map((s) => [s.kind, s.content]));
  return (
    <BuhariMaterial
      materialId={m.id} title={m.title} ingest={m.ingest_status} ingestError={m.ingest_error}
      isStaff={profile.data?.role === "admin" || profile.data?.role === "moderator"}
      stored={stored} initialTab={tab}
      initialSession={session.data ? { id: session.data.id, mode: session.data.mode, messages: msgs } : null}
      used={count ?? 0}
    />
  );
}
