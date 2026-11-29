import "server-only";
import { createClient } from "./server";

/** Server-side staff check: reads the caller's own role through their session (RLS). Never trust the client. */
export async function getStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  const isStaff = profile?.role === "moderator" || profile?.role === "admin";
  return { supabase, user, profile: isStaff ? profile : null };
}
