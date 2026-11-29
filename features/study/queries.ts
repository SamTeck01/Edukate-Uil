import "server-only";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getStaff } from "@/lib/supabase/staff";

/** Loads the material for a study screen (RLS applies) and the viewer's staff flag. Redirects/404s as needed. */
export async function loadStudyMaterial(rawId: string, path: string) {
  const id = z.string().uuid().safeParse(rawId);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${path}/${id.data}`);
  const { data: m } = await supabase.from("materials").select("id, title, ingest_status, courses(code)").eq("id", id.data).maybeSingle();
  if (!m) notFound();
  const { profile } = await getStaff();
  return { supabase, user, material: m, isStaff: !!profile };
}
