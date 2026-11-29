"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { ingestMaterial } from "@/lib/ai/ingest";

/** Staff-only: re-run ingestion (extract, chunk, embed) for one material. */
export async function reindexFromHealth(id: string): Promise<{ ok: true; chunks: number } | { ok: false; error: string }> {
  const uuid = z.string().uuid().safeParse(id);
  if (!uuid.success) return { ok: false, error: "Invalid material." };
  const { supabase, profile } = await getStaff();
  if (!profile) return { ok: false, error: "You don’t have permission to do that." };
  const r = await ingestMaterial(supabase, uuid.data);
  revalidatePath("/admin/buhari");
  return r.status === "failed" ? { ok: false, error: r.message ?? "Indexing failed." } : { ok: true, chunks: r.chunks };
}
