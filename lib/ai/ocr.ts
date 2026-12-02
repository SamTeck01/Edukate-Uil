import "server-only";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { PageText } from "./chunk";

const BASE = "https://integrate.api.nvidia.com/v1/chat/completions";
const VISION_MODELS = (process.env.AI_VISION_MODELS ?? "nvidia/nemotron-3.5-super-vl-120b-a12b,google/gemma-3-12b-it")
  .split(",").map((s) => s.trim()).filter(Boolean);
const PROMPT =
  "Transcribe all text on this page of a university lecture document exactly as written, in reading order. " +
  "Keep headings, lists, equations (plain text, e.g. H2O, x^2) and table rows (cells separated by ' | '). " +
  "Do not summarise, explain or add anything. If the page has no readable text, reply with an empty message.";
const CONCURRENCY = 6;
export const MAX_OCR_PAGES = 40;

/** Render one PDF page to a JPEG (long edge ≈ 1600px) for the vision model. */
async function renderPages(bytes: Uint8Array, limit: number): Promise<{ page: number; jpeg: Buffer }[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs")).href;
  const { createCanvas } = await import("@napi-rs/canvas");
  const task = pdfjs.getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true });
  const doc = await task.promise;
  const out: { page: number; jpeg: Buffer }[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, limit); n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2.5, 1600 / Math.max(base.width, base.height)) });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await page.render({ canvas: canvas as any, canvasContext: ctx as any, viewport }).promise;
    out.push({ page: n, jpeg: await canvas.encode("jpeg", 80) });
    page.cleanup();
  }
  await task.destroy();
  return out;
}

async function transcribe(jpeg: Buffer): Promise<string> {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) throw new Error("NVIDIA_API_KEY is not set");
  let last = "";
  for (const model of VISION_MODELS) {
    try {
      const res = await fetch(BASE, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          model, temperature: 0, max_tokens: 3000, stream: false, chat_template_kwargs: { enable_thinking: false },
          messages: [{ role: "user", content: [
            { type: "text", text: PROMPT },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${jpeg.toString("base64")}` } },
          ] }],
        }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!res.ok) { last = `${model}: ${res.status}`; continue; }
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return (json.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    } catch (e) {
      last = `${model}: ${e instanceof Error ? e.message : "error"}`;
    }
  }
  throw new Error(`OCR failed (${last})`);
}

/** OCR a scanned PDF page by page with a vision model. Pages that fail come back empty rather than failing the whole file. */
export async function ocrPages(bytes: Uint8Array, limit = MAX_OCR_PAGES): Promise<PageText[]> {
  const images = await renderPages(bytes, limit);
  const out: PageText[] = new Array(images.length);
  let i = 0, failures = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (i < images.length) {
      const k = i++;
      try { out[k] = { page: images[k].page, text: await transcribe(images[k].jpeg) }; }
      catch { failures++; out[k] = { page: images[k].page, text: "" }; }
    }
  }));
  if (failures === images.length) throw new Error("OCR failed on every page");
  return out;
}
