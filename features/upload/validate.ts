import "server-only";
import { createHash } from "node:crypto";
import { deleteObject, headObject, signedGetUrl } from "@/lib/storage/r2";
import { UPLOAD_MAX_BYTES } from "./schemas";

export type PdfCheck = { ok: true; size: number; hash: string; pageCount: number | null } | { ok: false; error: string };

/** Server-side re-validation of a file already in R2: exists, size, PDF signature, own SHA-256, best-effort page count. */
export async function checkStoredPdf(key: string): Promise<PdfCheck> {
  const head = await headObject(key).catch(() => null);
  if (!head) return { ok: false, error: "We couldn’t find your file. Upload it again." };
  if (head.size === 0 || head.size > UPLOAD_MAX_BYTES) return { ok: false, error: "That file is empty or larger than 25 MB." };
  const res = await fetch(await signedGetUrl(key, { expiresIn: 120 }));
  if (!res.ok) return { ok: false, error: "We couldn’t read your file. Try again." };
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    await deleteObject(key).catch(() => undefined);
    return { ok: false, error: "That file isn’t a valid PDF. Choose another file." };
  }
  return {
    ok: true, size: head.size, hash: createHash("sha256").update(bytes).digest("hex"),
    pageCount: (bytes.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? []).length || null,
  };
}
