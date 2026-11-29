import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { ExamRow } from "@/features/exams/exam-form";
import { ErrorState } from "@/components/ui/error-state";
import { isoToLagosYmd } from "@/lib/study/focus";

export const metadata = { title: "Exam dates — edukate" };

export default async function ExamsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/exams");
  const { data: sc, error } = await supabase.from("student_courses").select("courses(id, code, title)").eq("student_id", user.id).order("added_at");
  const courses = (sc ?? []).flatMap((r) => (r.courses ? [r.courses] : []));
  const { data: exams, error: e2 } = courses.length
    ? await supabase.from("exams").select("course_id, student_id, exam_at").in("course_id", courses.map((c) => c.id))
    : { data: [], error: null };

  return (
    <>
      <BackHeader title="Exam dates" back="/dashboard" />
      {error || e2 ? (
        <ErrorState message="We couldn’t load your exam dates. Refresh the page to try again." />
      ) : courses.length === 0 ? (
        <div className="rounded-[24px] border border-white/90 bg-white p-5 text-sm text-text-2 shadow-card">
          Add your courses first, then set an exam date for each.{" "}
          <Link href="/profile/courses" className="font-semibold text-ink underline">Add courses</Link>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-text-2">Your dates are private. The dashboard shows the nearest one.</p>
          <ul className="flex flex-col gap-2.5">
            {courses.map((c) => {
              const mine = exams?.find((x) => x.course_id === c.id && x.student_id === user.id);
              const off = exams?.find((x) => x.course_id === c.id && x.student_id === null);
              return <ExamRow key={c.id} courseId={c.id} code={c.code} title={c.title} official={off ? isoToLagosYmd(off.exam_at) : null} personal={mine ? isoToLagosYmd(mine.exam_at) : null} />;
            })}
          </ul>
        </>
      )}
    </>
  );
}
