import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { CoursesStep } from "@/features/onboarding/courses-step";

export const metadata = { title: "My courses — edukate" };

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile/courses");
  const { data: p } = await supabase.from("profiles").select("department_id, level, departments(name)").eq("id", user.id).single();

  if (!p?.department_id || !p.level) {
    return (
      <>
        <BackHeader title="My courses" />
        <div className="rounded-[24px] bg-white p-6 shadow-card">
          <p className="font-semibold">Set your department and level first</p>
          <p className="mt-1 text-sm text-text-2">We use them to show the courses that apply to you.</p>
          <Link href="/profile/edit" className="mt-5 flex h-12 items-center justify-center rounded-full bg-ink font-semibold text-white">Edit profile</Link>
        </div>
      </>
    );
  }
  const [{ data: courses, error }, { data: mine }] = await Promise.all([
    supabase.from("courses").select("id, code, title").is("archived_at", null).eq("department_id", p.department_id).eq("level", p.level).order("code"),
    supabase.from("student_courses").select("course_id").eq("student_id", user.id),
  ]);
  if (error) throw new Error("Could not load courses");
  return (
    <>
      <BackHeader title="My courses" />
      <p className="-mt-2 text-sm text-text-2">Showing {p.departments?.name}, {p.level} level.</p>
      <CoursesStep from="profile" courses={courses ?? []} initial={(mine ?? []).map((m) => m.course_id)} />
    </>
  );
}
