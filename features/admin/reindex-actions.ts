"use server";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { ingestMaterial } from "@/lib/ai/ingest";

/** Admin-only: rebuild Buhari's index for one material. */
export async function reindexMaterial(id: string): Promise<{ ok: true; chunks: number } | { ok: false; error: string }> {
  const uuid = z.string().uuid().safeParse(id);
  if (!uuid.success) return { ok: false, error: "Invalid material." };
  const { supabase, profile } = await getStaff();
  if (profile?.role !== "admin") return { ok: false, error: "Only admins can re-index." };
  const r = await ingestMaterial(supabase, uuid.data);
  return r.status === "failed" ? { ok: false, error: r.message ?? "Indexing failed." } : { ok: true, chunks: r.chunks };
}

/** Admin-only backfill: index approved materials that aren't ready yet (2 per call; includes scanned PDFs, now read with OCR). */
export async function reindexPending(): Promise<{ ok: true; done: number; failed: number } | { ok: false; error: string }> {
  const { supabase, profile } = await getStaff();
  if (profile?.role !== "admin") return { ok: false, error: "Only admins can re-index." };
  const { data } = await supabase.from("materials").select("id").eq("status", "approved").is("deleted_at", null).in("ingest_status", ["pending", "failed", "unsupported"]).limit(2); // small batches: scanned PDFs need OCR (~1 min per 6 pages)
  let done = 0;
  let failed = 0;
  for (const m of data ?? []) {
    if ((await ingestMaterial(supabase, m.id)).status === "failed") failed++;
    else done++;
  }
  return { ok: true, done, failed };
}
