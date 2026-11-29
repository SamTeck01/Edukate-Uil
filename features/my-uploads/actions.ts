"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { metadataSchema } from "@/features/upload/schemas";

export type EditState = { status: "idle" } | { status: "error"; fieldErrors?: Record<string, string>; formError?: string };

/** Correct details and resubmit. RLS only allows this while pending / needs_correction, and only sets it back to pending. */
export async function resubmitUpload(_prev: EditState, formData: FormData): Promise<EditState> {
  const id = z.string().uuid().safeParse(formData.get("id"));
  const parsed = metadataSchema.safeParse({ ...Object.fromEntries(formData), downloadAllowed: formData.get("downloadAllowed") === "on" });
  if (!id.success) return { status: "error", formError: "That upload can’t be edited." };
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { status: "error", fieldErrors: fe };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-uploads");
  const m = parsed.data;
  const { data, error } = await supabase.from("materials").update({
    title: m.title, course_id: m.courseId, material_type: m.materialType, academic_session: m.academicSession || null,
    description: m.description || null, download_allowed: m.downloadAllowed, status: "pending", updated_at: new Date().toISOString(),
  }).eq("id", id.data).eq("uploader_id", user.id).in("status", ["pending", "needs_correction"]).select("id");
  if (error || !data?.length) return { status: "error", formError: "This upload can no longer be edited — it may already have been reviewed." };
  revalidatePath("/my-uploads");
  redirect("/my-uploads?saved=1");
}
