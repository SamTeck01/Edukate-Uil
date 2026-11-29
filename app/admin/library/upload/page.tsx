import { UploadWizard } from "@/features/upload/upload-wizard";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff upload · Admin · edukate" };

export default async function StaffUploadPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null; // layout renders the 403
  const { data, error } = await supabase.from("courses").select("id, code, title, level, semester, departments(name)").is("archived_at", null).order("code");
  if (error) throw new Error("Could not load courses");
  const courses = data.map((c) => ({ id: c.id, code: c.code, title: c.title, level: c.level, semester: c.semester, department: c.departments?.name ?? null }));
  return <div className="max-w-xl"><UploadWizard courses={courses} staff /></div>;
}
