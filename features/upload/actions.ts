"use server";
import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { deleteObject, headObject, signedGetUrl, signedPutUrl } from "@/lib/storage/r2";
import { metadataSchema, sha256Schema, uploadKeySchema, UPLOAD_MAX_BYTES, type Metadata } from "./schemas";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Step 1: validate the file's declared type + size, then hand back a 5-minute upload link into the student's folder. */
export async function createUploadUrl(input: { size: number; type: string }): Promise<{ ok: true; key: string; url: string } | { ok: false; error: string }> {
  const parsed = z.object({ size: z.number().int().positive().max(UPLOAD_MAX_BYTES), type: z.literal("application/pdf") }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Only PDF files up to 25 MB can be uploaded." };
  const { user } = await requireUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const key = `uploads/${user.id}/${randomUUID()}.pdf`;
  return { ok: true, key, url: await signedPutUrl(key, 300) };
}

/** Remove an uploaded file the student cancelled or replaced (only their own folder). */
export async function discardUpload(key: string) {
  const { user } = await requireUser();
  if (!user || !uploadKeySchema.safeParse(key).success || !key.startsWith(`uploads/${user.id}/`)) return;
  await deleteObject(key).catch(() => undefined);
}

export type DuplicateResult = {
  exact: { visible: boolean; id: string | null; title: string | null; status: string } | null;
  similar: { id: string; title: string; status: string; similarity: number }[];
};

/** Step 3: exact (same file hash) and likely (similar title, same course + type) duplicates. */
export async function checkDuplicates(input: { hash: string; courseId: string; materialType: string; title: string }): Promise<DuplicateResult | { error: string }> {
  const p = z.object({ hash: sha256Schema, courseId: z.string().uuid(), materialType: metadataSchema.shape.materialType, title: z.string().min(1).max(140) }).safeParse(input);
  if (!p.success) return { error: "Check the details and try again." };
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Please log in again." };
  const [exact, similar] = await Promise.all([
    supabase.rpc("material_by_hash", { p_hash: p.data.hash }),
    supabase.rpc("find_similar_materials", { p_course: p.data.courseId, p_type: p.data.materialType, p_title: p.data.title }),
  ]);
  if (exact.error || similar.error) return { error: "We couldn’t check for duplicates. Try again." };
  return { exact: exact.data[0] ?? null, similar: (similar.data ?? []).map((s) => ({ ...s, similarity: Math.round(s.similarity * 100) })) };
}

export type SubmitResult = { ok: true; id: string } | { ok: false; error: string; duplicateId?: string | null };

/**
 * Step 5: the server re-validates the stored file itself (exists, size, PDF signature, its own SHA-256)
 * before creating a `pending` material. The unique hash index blocks exact duplicates even in a race.
 */
export async function submitMaterial(input: { key: string; fileName: string; meta: Metadata }): Promise<SubmitResult> {
  const p = z.object({ key: uploadKeySchema, fileName: z.string().trim().min(1).max(200), meta: metadataSchema }).safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the details and try again." };
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { key, fileName, meta } = p.data;
  if (!key.startsWith(`uploads/${user.id}/`)) return { ok: false, error: "That upload doesn’t belong to you." };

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
  const hash = createHash("sha256").update(bytes).digest("hex");
  // Best-effort page count for progress (works for most PDFs; null when the page tree is compressed).
  const pageCount = (bytes.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? []).length || null;

  const { data, error } = await supabase.from("materials").insert({
    title: meta.title, course_id: meta.courseId, material_type: meta.materialType,
    academic_session: meta.academicSession || null, description: meta.description || null,
    download_allowed: meta.downloadAllowed, file_path: key, file_name: fileName.replace(/[^\w.\- ()]/g, "_"),
    file_size: head.size, mime_type: "application/pdf", file_hash: hash, page_count: pageCount,
    uploader_id: user.id, status: "pending",
  }).select("id").single();

  if (error) {
    if (error.code === "23505") {
      const { data: dup } = await supabase.rpc("material_by_hash", { p_hash: hash });
      return { ok: false, error: "This material already exists in the library.", duplicateId: dup?.[0]?.id ?? null };
    }
    return { ok: false, error: "We couldn’t submit your material. Your details are kept — try again." };
  }
  revalidatePath("/my-uploads");
  revalidatePath("/profile");
  return { ok: true, id: data.id };
}
