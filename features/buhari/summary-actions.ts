"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getStaff } from "@/lib/supabase/staff";
import { ingestMaterial } from "@/lib/ai/ingest";
import { streamChat } from "@/lib/ai/provider";
import { buildSummaryMessages, pickSummaryChunks } from "@/lib/ai/buhari";

type R = { ok: true; content: string; generated: boolean } | { ok: false; error: string; busy?: boolean };
const input = z.object({ id: z.string().uuid(), kind: z.enum(["summary", "simple"]) });

/** Returns the stored summary; generates + stores it once if missing. Everyone then reads the stored row. */
export async function getOrCreateSummary(id: string, kind: "summary" | "simple"): Promise<R> {
  const p = input.safeParse({ id, kind });
  if (!p.success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const stored = await supabase.from("ai_summaries").select("content").eq("material_id", p.data.id).eq("kind", p.data.kind).maybeSingle();
  if (stored.data) return { ok: true, content: stored.data.content, generated: false };

  const { data: m } = await supabase.from("materials").select("title, ingest_status").eq("id", p.data.id).maybeSingle();
  if (!m) return { ok: false, error: "Material not found." };
  if (m.ingest_status !== "ready") return { ok: false, error: "Buhari hasn’t read this material yet." };
  const { data: chunks } = await supabase.from("material_chunks").select("page, content").eq("material_id", p.data.id).order("page").order("chunk_index").limit(400);
  if (!chunks?.length) return { ok: false, error: "This material has no readable text." };

  try {
    const { model, stream } = await streamChat(buildSummaryMessages(m.title, p.data.kind, pickSummaryChunks(chunks)), { temperature: 0.2, maxTokens: 1400 });
    let text = "";
    for await (const d of stream) text += d;
    text = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    const { data, error } = await supabase.rpc("save_ai_summary", { p_material: p.data.id, p_kind: p.data.kind, p_content: text, p_model: model });
    if (error || !data) return { ok: false, error: "Couldn’t save the summary. Try again." };
    return { ok: true, content: data, generated: true };
  } catch (e) {
    console.error("[summary] generation failed:", e instanceof Error ? e.message : e);
    return { ok: false, error: "Buhari is busy, try again in a moment.", busy: true };
  }
}

/** Staff only: retry indexing when a material failed to ingest. */
export async function retryIngest(id: string): Promise<{ ok: boolean; error?: string }> {
  const uuid = z.string().uuid().safeParse(id);
  if (!uuid.success) return { ok: false, error: "Invalid material." };
  const { supabase, profile } = await getStaff();
  if (!profile || !["admin", "moderator"].includes(profile.role)) return { ok: false, error: "Only staff can retry indexing." };
  const r = await ingestMaterial(supabase, uuid.data);
  return r.status === "ready" ? { ok: true } : { ok: false, error: r.message ?? "Indexing failed." };
}
