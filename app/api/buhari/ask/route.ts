import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { embed, streamChat } from "@/lib/ai/provider";
import { DAILY_LIMIT, REFUSAL, buildAskMessages, dailyState, parseCitations } from "@/lib/ai/buhari";

export const maxDuration = 60;
const body = z.object({
  materialId: z.string().uuid(),
  sessionId: z.string().uuid().optional(),
  question: z.string().trim().min(1).max(1000),
  mode: z.enum(["explain", "guide"]).default("explain"),
  showAnswer: z.boolean().optional(),
});
const err = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });

/** Streams a grounded answer (plain text). Session id comes back in the x-session-id header. */
export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("invalid", 400);
  const { materialId, question, mode, showAnswer } = p.data;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return err("auth", 401);

  const { data: m } = await supabase.from("materials").select("id, title, ingest_status").eq("id", materialId).maybeSingle();
  if (!m) return err("not_found", 404);
  if (m.ingest_status !== "ready") return err("not_ready", 409);

  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await supabase.from("chat_messages").select("id", { count: "exact", head: true }).eq("student_id", user.id).eq("role", "user").gte("created_at", since);
  const lim = dailyState(count ?? 0);
  if (lim.blocked) return err("limit", 429, { limit: DAILY_LIMIT });

  // Session: reuse only if it is the student's own and for THIS material (never silently switch).
  let sessionId = p.data.sessionId;
  if (sessionId) {
    const { data: s } = await supabase.from("chat_sessions").select("id, material_id").eq("id", sessionId).maybeSingle();
    if (!s || s.material_id !== materialId) return err("session", 400);
    await supabase.from("chat_sessions").update({ mode, updated_at: new Date().toISOString() }).eq("id", sessionId);
  } else {
    const { data: s, error } = await supabase.from("chat_sessions").insert({ student_id: user.id, material_id: materialId, mode }).select("id").single();
    if (error || !s) return err("session", 500);
    sessionId = s.id;
  }

  const { data: hist } = await supabase.from("chat_messages").select("role, content").eq("session_id", sessionId).order("created_at", { ascending: false }).limit(8);
  const history = (hist ?? []).reverse().map((h) => ({ role: h.role, content: h.content }));

  let chunks: { page: number; content: string }[];
  let started: Awaited<ReturnType<typeof streamChat>>;
  try {
    const [vec] = await embed([question], "query");
    const { data, error } = await supabase.rpc("match_chunks", { p_material: materialId, p_query: JSON.stringify(vec), p_k: 6 });
    if (error) throw new Error(error.message);
    chunks = data ?? [];
    started = await streamChat(buildAskMessages({ title: m.title, mode, chunks, history, question, showAnswer }), { temperature: 0.2, maxTokens: 900 });
  } catch {
    return err("busy", 503);
  }

  const save = (role: "user" | "assistant", content: string, extra: { citations?: number[]; model?: string } = {}) =>
    supabase.from("chat_messages").insert({ session_id: sessionId!, student_id: user.id, role, content, citations: extra.citations ?? [], model: extra.model ?? null });
  await save("user", question);

  const enc = new TextEncoder();
  const valid = chunks.map((c) => c.page);
  const out = new ReadableStream({
    async start(ctl) {
      let text = "";
      try {
        for await (const d of started.stream) { text += d; ctl.enqueue(enc.encode(d)); }
      } catch { /* stream cut: keep what we have */ }
      const clean = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      if (clean) await save("assistant", clean, { citations: clean.startsWith(REFUSAL) ? [] : parseCitations(clean, valid), model: started.model });
      ctl.close();
    },
  });
  return new Response(out, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-session-id": sessionId!, "x-accel-buffering": "no", "x-left": String(lim.left - 1) } });
}
