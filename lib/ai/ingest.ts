import "server-only";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { signedGetUrl } from "@/lib/storage/r2";
import { embed } from "./provider";
import { chunkPages, type PageText } from "./chunk";
import { ocrPages } from "./ocr";

type Db = SupabaseClient<Database>;
export type IngestResult = { status: "ready" | "unsupported" | "failed"; chunks: number; message?: string };

const BATCH = 16;
const MIN_TEXT_CHARS = 10; // below this across the whole PDF we treat it as scanned / image-only

async function extractPages(bytes: Uint8Array): Promise<PageText[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // The bundled server chunk can't find the worker next to itself; point at the real file in node_modules.
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs")).href;
  const task = pdfjs.getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true });
  const doc = await task.promise;
  const pages: PageText[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    const text = tc.items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : " ") : "")).join("");
    pages.push({ page: n, text });
  }
  await task.destroy();
  return pages;
}

/**
 * Ingest one material: R2 → text per page → page-tagged chunks → embeddings → material_chunks.
 * `supabase` must be a STAFF session (the write functions check is_staff()); never pass a student client.
 */
export async function ingestMaterial(supabase: Db, materialId: string): Promise<IngestResult> {
  const setStatus = (status: string, error?: string) => supabase.rpc("set_ingest_status", { p_material: materialId, p_status: status, p_error: error });
  try {
    const { data: m } = await supabase.from("materials").select("file_path").eq("id", materialId).maybeSingle();
    if (!m) return { status: "failed", chunks: 0, message: "Material not found" };
    await setStatus("processing");
    const res = await fetch(await signedGetUrl(m.file_path, { expiresIn: 300 }));
    if (!res.ok) throw new Error(`Could not read file (${res.status})`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let pages = await extractPages(bytes.slice());
    let chunks = chunkPages(pages);
    if (pages.reduce((n, p) => n + p.text.trim().length, 0) < MIN_TEXT_CHARS || !chunks.length) {
      // Scanned / photographed PDF: read the page images with a vision model instead.
      pages = await ocrPages(bytes);
      chunks = chunkPages(pages);
    }
    if (!chunks.length) {
      const msg = "Buhari couldn’t find readable text in this PDF, even after scanning the pages.";
      await supabase.rpc("replace_material_chunks", { p_material: materialId, p_chunks: [] });
      await setStatus("unsupported", msg);
      return { status: "unsupported", chunks: 0, message: msg };
    }
    for (let i = 0; i < chunks.length; i += BATCH) {
      const slice = chunks.slice(i, i + BATCH);
      const vectors = await embed(slice.map((c) => c.content), "passage");
      const rows = slice.map((c, k) => ({ page: c.page, chunk_index: c.chunkIndex, content: c.content, token_estimate: c.tokenEstimate, embedding: JSON.stringify(vectors[k]) }));
      const { error } = await supabase.rpc("replace_material_chunks", { p_material: materialId, p_chunks: rows, p_append: i > 0 });
      if (error) throw new Error(error.message);
    }
    await setStatus("ready");
    return { status: "ready", chunks: chunks.length };
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : "Ingestion failed";
    await setStatus("failed", msg);
    return { status: "failed", chunks: 0, message: msg };
  }
}
