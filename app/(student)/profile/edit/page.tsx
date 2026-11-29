import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveAvatarUrl } from "@/lib/storage/avatar-url";
import { BackHeader } from "@/features/profile/back-header";
import { EditProfileForm } from "@/features/profile/edit-form";

export const metadata = { title: "Edit profile — edukate" };

export default async function EditProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile/edit");
  const [{ data: p, error }, { data: departments, error: dErr }] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url, department_id, level").eq("id", user.id).single(),
    supabase.from("departments").select("id, name").order("name"),
  ]);
  if (error || dErr || !p || !departments) throw new Error("Could not load your profile");
  return (
    <>
      <BackHeader title="Edit profile" />
      <EditProfileForm userId={user.id} fullName={p.full_name} avatarUrl={await resolveAvatarUrl(p.avatar_url)} departmentId={p.department_id} level={p.level} departments={departments} />
    </>
  );
}
