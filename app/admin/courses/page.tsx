import { CoursesAdmin } from "@/features/admin/courses-admin";
import { ErrorState } from "@/components/ui/error-state";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";
export const metadata = { title: "Courses · Admin · edukate" };

/** Lagos is UTC+1 all year (no DST). */
const toLagosLocal = (iso: string) => new Date(new Date(iso).getTime() + 3_600_000).toISOString().slice(0, 16);

export default async function AdminCoursesPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null; // layout renders the 403
  if (profile.role !== "admin") {
    return (
      <>
        <h1 className="text-[34px] font-medium tracking-[-0.035em]">Courses</h1>
        <div role="alert" className="mt-6 max-w-xl rounded-[24px] bg-white p-6 shadow-card">
          <p className="font-semibold">Administrators only</p>
          <p className="mt-1 text-sm text-text-2">Course and department management is limited to administrators. Moderators can use the review queue, reports and library.</p>
        </div>
      </>
    );
  }
  const [depts, courses, mats, exams] = await Promise.all([
    supabase.from("departments").select("id, name, archived_at").order("name"),
    supabase.from("courses").select("id, code, title, department_id, level, semester, archived_at").order("code"),
    supabase.from("materials").select("course_id").eq("status", "approved"),
    supabase.from("exams").select("course_id, exam_at").is("student_id", null),
  ]);
  if (depts.error || courses.error) return <><h1 className="text-[34px] font-medium tracking-[-0.035em]">Courses</h1><ErrorState message="We couldn’t load courses. Check your connection and try again." /></>;
  const counts: Record<string, number> = {};
  for (const m of mats.data ?? []) counts[m.course_id] = (counts[m.course_id] ?? 0) + 1;
  const examBy: Record<string, string> = {};
  for (const e of exams.data ?? []) examBy[e.course_id] = toLagosLocal(e.exam_at);
  return (
    <CoursesAdmin
      departments={(depts.data ?? []).map((d) => ({ id: d.id, name: d.name, archived: !!d.archived_at }))}
      courses={(courses.data ?? []).map((c) => ({ id: c.id, code: c.code, title: c.title, departmentId: c.department_id, level: c.level, semester: c.semester, archived: !!c.archived_at, materials: counts[c.id] ?? 0, exam: examBy[c.id] ?? "" }))}
    />
  );
}
