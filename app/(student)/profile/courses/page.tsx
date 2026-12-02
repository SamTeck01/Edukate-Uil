import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { CoursesStep } from "@/features/onboarding/courses-step";
import { loadCourseChoices } from "@/features/onboarding/course-choices";

export const metadata = { title: "My courses — edukate" };

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile/courses");
  const { data: p } = await supabase.from("profiles").select("department_id, level, departments(name)").eq("id", user.id).single();
  const [courses, { data: mine }] = await Promise.all([
    loadCourseChoices(supabase, p?.department_id ?? null, p?.level ?? null),
    supabase.from("student_courses").select("course_id").eq("student_id", user.id),
  ]);
  return (
    <>
      <BackHeader title="My courses" />
      <p className="-mt-2 text-sm text-text-2">
        {p?.department_id && p.level ? `Suggested for ${p.departments?.name}, ${p.level} level. Search to add any other course, including carry-overs and electives.` : "Search and add any course you take."}
      </p>
      <CoursesStep from="profile" courses={courses} initial={(mine ?? []).map((m) => m.course_id)} />
    </>
  );
}
