"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { putObject, deleteObject } from "@/lib/storage/r2";
import { AVATAR_MAX_BYTES, avatarKey, isOwnAvatarKey, isR2AvatarKey, matchesSignature, validateAvatar } from "@/lib/storage/avatar";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { firstErrors } from "@/features/auth/schemas";
import { changePasswordSchema, profileEditSchema } from "./schemas";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");
  return { supabase, user };
}

export type FormState = { status: "idle" } | { status: "error"; fieldErrors?: Record<string, string>; formError?: string };

export type UploadAvatarResult = { ok: true; key: string } | { ok: false; error: string };

/** Validates type, size and file signature on the server, then stores the picture in R2. */
export async function uploadAvatar(formData: FormData): Promise<UploadAvatarResult> {
  const { user } = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Choose a picture first." };
  const bad = validateAvatar(file.type, file.size);
  if (bad) return { ok: false, error: bad };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > AVATAR_MAX_BYTES || !matchesSignature(file.type, bytes)) return { ok: false, error: "That file isn’t a valid image." };
  const key = avatarKey(user.id, randomUUID(), file.type);
  try { await putObject(key, bytes, file.type); } catch { return { ok: false, error: "We couldn’t upload that picture. Try again." }; }
  return { ok: true, key };
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = profileEditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: firstErrors(parsed.error) };
  const { supabase, user } = await requireUser();
  const { fullName, departmentId, level, avatarPath } = parsed.data;

  const patch: { full_name: string; department_id: string; level: number; avatar_url?: string | null } = { full_name: fullName, department_id: departmentId, level };
  if (avatarPath) {
    // Only accept an R2 key inside the student's own folder (uploadAvatar validated type + size).
    if (!isOwnAvatarKey(avatarPath, user.id)) return { status: "error", formError: "That picture couldn’t be used. Try another." };
    patch.avatar_url = avatarPath;
  }
  if (formData.get("removeAvatar") === "1" && !avatarPath) patch.avatar_url = null;

  const { data: before } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { status: "error", formError: "We couldn’t save your changes. Please try again." };
  // Drop the previous R2 picture (legacy Supabase-hosted URLs are left alone).
  const old = before?.avatar_url;
  if ("avatar_url" in patch && isR2AvatarKey(old) && old !== patch.avatar_url && isOwnAvatarKey(old, user.id)) await deleteObject(old).catch(() => {});
  revalidatePath("/", "layout"); // name/avatar/department appear across the app
  redirect("/profile?saved=profile");
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: firstErrors(parsed.error) };
  const { supabase, user } = await requireUser();

  // Re-authenticate with the current password before allowing the change.
  const { error: reauth } = await supabase.auth.signInWithPassword({ email: user.email!, password: parsed.data.currentPassword });
  if (reauth) {
    if (reauth.status === 429) return { status: "error", formError: "Too many attempts. Please wait a minute and try again." };
    return { status: "error", fieldErrors: { currentPassword: "Current password is incorrect" } };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { status: "error", fieldErrors: { password: "Choose a stronger password" } };
    return { status: "error", formError: "We couldn’t change your password. Please try again." };
  }
  redirect("/profile?saved=password");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}
