"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { deleteObject } from "@/lib/storage/r2";
import { uploadKeySchema } from "@/features/upload/schemas";
import { checkStoredPdf } from "@/features/upload/validate";
import { libraryEditSchema } from "./library-schema";

export type LibResult = { ok: true } | { ok: false; error: string; field?: string };
const FAIL = { ok: false as const, error: "Couldn’t save that. Please try again." };
const id = z.string().uuid();

/** Moderators and admins; re-checked on every call. */
async function staff() {
  const { supabase, user, profile } = await getStaff();
  if (!user || !profile) return null;
  return { supabase, uid: user.id, role: profile.role };
}
type Staff = NonNullable<Awaited<ReturnType<typeof staff>>>;
const DENIED = { ok: false as const, error: "You don’t have permission to do that." };
const audit = (s: Staff, action: string, entityId: string, details: Record<string, unknown>) =>
  s.supabase.from("audit_log").insert({ actor_id: s.uid, action, entity: "material", entity_id: entityId, details: details as never });
const refresh = (materialId?: string) => {
  revalidatePath("/admin/library"); revalidatePath("/library"); revalidatePath("/dashboard"); revalidatePath("/courses/[code]", "page");
  if (materialId) revalidatePath(`/materials/${materialId}`);
};

export async function updateMaterialMeta(input: unknown): Promise<LibResult> {
  const p = libraryEditSchema.safeParse(input);
  if (!p.success) { const i = p.error.issues[0]; return { ok: false, error: i.message, field: String(i.path[0] ?? "") }; }
  const s = await staff(); if (!s) return DENIED;
  const v = p.data;
  const { data: before } = await s.supabase.from("materials").select("title, course_id, material_type, academic_session, description").eq("id", v.id).maybeSingle();
  if (!before) return { ok: false, error: "That material no longer exists." };
  const row = { title: v.title, course_id: v.courseId, material_type: v.materialType, academic_session: v.academicSession || null, description: v.description || null, updated_at: new Date().toISOString() };
  const { error } = await s.supabase.from("materials").update(row).eq("id", v.id);
  if (error) return FAIL;
  await audit(s, "material.edited", v.id, { before, after: row });
  refresh(v.id); return { ok: true };
}

export async function setMaterialFlag(input: { id: string; flag: "is_verified" | "download_allowed"; value: boolean }): Promise<LibResult> {
  const p = z.object({ id, flag: z.enum(["is_verified", "download_allowed"]), value: z.boolean() }).safeParse(input);
  if (!p.success) return FAIL;
  const s = await staff(); if (!s) return DENIED;
  const { error } = await s.supabase.from("materials").update(p.data.flag === "is_verified" ? { is_verified: p.data.value, updated_at: new Date().toISOString() } : { download_allowed: p.data.value, updated_at: new Date().toISOString() }).eq("id", p.data.id);
  if (error) return FAIL;
  await audit(s, p.data.flag === "is_verified" ? (p.data.value ? "material.verified" : "material.unverified") : "material.download_toggled", p.data.id, { [p.data.flag]: p.data.value });
  refresh(p.data.id); return { ok: true };
}

/** Replace the PDF: re-validates the new object like submitMaterial, keeps the row id, deletes the old object afterwards. */
export async function replaceMaterialFile(input: { id: string; key: string; fileName: string }): Promise<LibResult> {
  const p = z.object({ id, key: uploadKeySchema, fileName: z.string().trim().min(1).max(200) }).safeParse(input);
  if (!p.success) return FAIL;
  const s = await staff(); if (!s) return DENIED;
  const { id: mid, key, fileName } = p.data;
  if (!key.startsWith(`uploads/${s.uid}/`)) return { ok: false, error: "That upload doesn’t belong to you." };
  const { data: old } = await s.supabase.from("materials").select("file_path, file_hash").eq("id", mid).maybeSingle();
  if (!old) return { ok: false, error: "That material no longer exists." };
  const chk = await checkStoredPdf(key);
  if (!chk.ok) return { ok: false, error: chk.error };
  const { data: dup } = await s.supabase.from("materials").select("id").eq("file_hash", chk.hash).neq("id", mid).neq("status", "rejected").is("deleted_at", null).limit(1);
  if (dup?.length) { await deleteObject(key).catch(() => undefined); return { ok: false, error: "That exact file already exists in the library." }; }
  const { error } = await s.supabase.from("materials").update({
    file_path: key, file_name: fileName.replace(/[^\w.\- ()]/g, "_"), file_size: chk.size, file_hash: chk.hash, mime_type: "application/pdf",
    page_count: chk.pageCount, updated_at: new Date().toISOString(),
  }).eq("id", mid);
  if (error) { await deleteObject(key).catch(() => undefined); return error.code === "23505" ? { ok: false, error: "That exact file already exists in the library." } : FAIL; }
  if (old.file_path !== key) await deleteObject(old.file_path).catch(() => undefined);
  await audit(s, "material.file_replaced", mid, { old_hash: old.file_hash, new_hash: chk.hash, file_name: fileName });
  refresh(mid); return { ok: true };
}

/** Soft delete: admins only. The row and file stay; students can no longer see it. */
export async function deleteMaterial(materialId: string): Promise<LibResult> {
  if (!id.safeParse(materialId).success) return FAIL;
  const s = await staff(); if (!s) return DENIED;
  if (s.role !== "admin") return { ok: false, error: "Only administrators can delete materials." };
  const { data: m } = await s.supabase.from("materials").select("title").eq("id", materialId).maybeSingle();
  const { error } = await s.supabase.from("materials").update({ deleted_at: new Date().toISOString(), deleted_by: s.uid }).eq("id", materialId);
  if (error) return FAIL;
  await audit(s, "material.deleted", materialId, { title: m?.title });
  refresh(materialId); return { ok: true };
}
