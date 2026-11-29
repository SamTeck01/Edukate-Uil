import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft01Icon, ArrowRight01Icon, Book02Icon, LibraryIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { createClient } from "@/lib/supabase/server";
import { courseSlug } from "@/lib/format";
import { CourseMaterialList, type CourseMaterial } from "@/features/course/material-list";
import { MyCoursesToggle } from "@/features/course/my-courses-toggle";
import { FocusSearchButton } from "@/features/course/focus-search-button";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  return { title: `${decodeURIComponent((await params).code)} — edukate` };
}

export default async function CoursePage({ params}: { params: Promise<{ code: string }> }) {
  const slug = courseSlug(decodeURIComponent((await params).code));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/courses/${slug}`);

  const { data: courses, error } = await supabase.from("courses").select("id, code, title, description, level, semester, departments(name)");
  if (error) throw new Error("Could not load the course");
  const course = courses.find((c) => courseSlug(c.code) === slug);
  if (!course) notFound();

  const [mats, mine, progress] = await Promise.all([
    supabase.from("materials").select("id, title, material_type, page_count, is_verified, academic_session")
      .eq("course_id", course.id).eq("status", "approved").order("created_at", { ascending: false }),
    supabase.from("student_courses").select("course_id").eq("student_id", user.id).eq("course_id", course.id).maybeSingle(),
    supabase.from("material_progress").select("material_id, status, last_page").eq("student_id", user.id),
  ]);
  if (mats.error || mine.error || progress.error) throw new Error("Could not load the course");

  const prog = new Map(progress.data.map((p) => [p.material_id, p]));
  const materials: CourseMaterial[] = mats.data.map((m) => ({
    id: m.id, title: m.title, type: m.material_type, pageCount: m.page_count, verified: m.is_verified, session: m.academic_session,
    status: prog.get(m.id)?.status ?? null, lastPage: prog.get(m.id)?.last_page ?? null,
  }));

  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/library" aria-label="Back to library" className="flex size-11 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
        {materials.length > 0 && (
          <FocusSearchButton />
        )}
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-[18px] shadow-card">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lavender text-lavender-fg"><Icon icon={Book02Icon} size={22} /></span>
          <MyCoursesToggle courseId={course.id} code={course.code} initial={!!mine.data} />
        </div>
        <p className="mt-3 text-sm font-bold text-text-2">{course.code}</p>
        <h1 className="text-[28px] font-medium leading-tight tracking-[-0.03em]">{course.title}</h1>
        {course.description && <p className="mt-1.5 text-sm text-text-3">{course.description}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
          {course.departments?.name && <span className="rounded-full bg-mint px-2.5 py-1 text-success">{course.departments.name}</span>}
          <span className="rounded-full bg-surface-2 px-2.5 py-1">{course.level} level</span>
          <span className="rounded-full bg-surface-2 px-2.5 py-1 capitalize">{course.semester} semester</span>
          <span className="rounded-full bg-surface-2 px-2.5 py-1">{materials.length} material{materials.length === 1 ? "" : "s"}</span>
        </div>
      </div>

      {materials.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={LibraryIcon} title="No materials yet" description={`Nothing has been shared for ${course.code} yet. If you have notes or past questions, upload them for your coursemates.`}
            action={{ label: "Upload a material", href: `/upload?course=${course.id}` }} />
          <p className="mt-4 text-center text-sm"><Link href="/library" className="inline-flex min-h-11 items-center font-semibold underline">Back to the library</Link></p>
        </div>
      ) : (
        <CourseMaterialList materials={materials} />
      )}

      <Link href={`/buhari?course=${slug}`} className="lift mt-5 flex items-center gap-3 rounded-[22px] border border-sage-3 bg-[linear-gradient(150deg,#DDF9C3,#ABEB71)] p-3.5 font-semibold">
        <span className="flex size-10 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#C8FA9E,var(--lime)_70%)]"><Icon icon={SparklesIcon} /></span>
        <span className="flex-1">Ask Buhari about {course.code}</span>
        <Icon icon={ArrowRight01Icon} className="nudge" />
      </Link>
    </>
  );
}
