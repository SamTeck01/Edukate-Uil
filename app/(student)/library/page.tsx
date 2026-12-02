import Link from "next/link";
import { ArrowUpRight01Icon, Book02Icon, CheckmarkBadge02Icon, LibraryIcon, ThumbsUpIcon, Upload04Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { createClient } from "@/lib/supabase/server";
import { courseSlug } from "@/lib/format";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { LibraryControls } from "@/features/library/controls";
import { librarySchema, MAX_SHOWN, PAGE_SIZE, toSearch } from "@/features/library/params";

export const metadata = { title: "Library — edukate" };

const card = "rounded-[22px] border border-white/90 bg-white shadow-card";
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = librarySchema.parse(await searchParams);
  const supabase = await createClient();

  const [results, departments, courses, sessions] = await Promise.all([
    supabase.rpc("search_materials", {
      p_q: params.q ?? null, p_department: params.dept ?? null, p_level: params.level ?? null, p_semester: params.sem ?? null,
      p_course: params.course ?? null, p_type: params.type ?? null, p_session: params.session ?? null,
      p_sort: params.sort, p_limit: params.n, p_offset: 0,
    }),
    supabase.from("departments").select("id, name").order("name"),
    supabase.from("courses").select("id, code, title, department_id, level, semester").is("archived_at", null).order("code"),
    supabase.rpc("library_sessions"),
  ]);
  if (results.error || departments.error || courses.error || sessions.error) throw new Error("Could not load the library");

  // Automated-test materials ("[E2E…]") are only ever shown to the test accounts.
  const { data: { user } } = await supabase.auth.getUser();
  const isTestAccount = !!user?.email?.endsWith("@edukate.test");
  const rows = (results.data ?? []).filter((r) => isTestAccount || !r.title.startsWith("[E2E"));
  const total = Number(rows[0]?.total_count ?? 0);

  // A query that looks like a course code also offers the course page itself.
  const qn = params.q?.toLowerCase().replace(/\s+/g, "");
  const courseHit = qn && qn.length >= 3 ? courses.data.find((c) => c.code.toLowerCase().replace(/\s+/g, "").startsWith(qn)) : undefined;
  let courseHitCount = 0;
  if (courseHit) {
    const { count } = await supabase.from("materials").select("id", { count: "exact", head: true }).eq("course_id", courseHit.id).eq("status", "approved");
    courseHitCount = count ?? 0;
  }

  const anyFilter = !!(params.q || params.dept || params.level || params.sem || params.course || params.type || params.session);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-[34px] font-medium tracking-[-0.035em]">Library</h1>
        <Link href="/upload" className={`${card} flex h-11 items-center gap-1.5 !rounded-full pl-2 pr-3.5 text-sm font-semibold`}>
          <span className="flex size-7 items-center justify-center rounded-full bg-lime"><Icon icon={Upload04Icon} size={15} /></span>Upload
        </Link>
      </div>

      <LibraryControls params={params} total={total} options={{ departments: departments.data, courses: courses.data, sessions: sessions.data.map((s) => s.academic_session) }}>
        {courseHit && (
          <Link href={`/courses/${courseSlug(courseHit.code)}`} className={`${card} lift mt-3 flex items-center gap-3 bg-[linear-gradient(150deg,#F1FCE6,#FFFFFF)] px-3.5 py-3`}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lavender text-lavender-fg"><Icon icon={Book02Icon} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{courseHit.code} · {courseHit.title}</span>
              <span className="block text-xs text-text-2">Course page · {courseHitCount} material{courseHitCount === 1 ? "" : "s"} · {courseHit.semester} semester</span>
            </span>
            <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full border border-line"><Icon icon={ArrowUpRight01Icon} size={15} className="nudge" /></span>
          </Link>
        )}

        {rows.length === 0 ? (
          <div className="mt-3">
            {anyFilter ? (
              <EmptyState icon={LibraryIcon} title="No materials match"
                description={params.q ? `Nothing found for “${params.q}” with these filters. Check the spelling, try a course code like CHM 101, or clear some filters.` : "No materials match these filters. Try removing one."}
                action={{ label: "Clear search and filters", href: "/library" }} />
            ) : (
              <EmptyState icon={LibraryIcon} title="The library is empty for now" description="No materials have been approved yet. Be the first to share one." action={{ label: "Upload a material", href: "/upload" }} />
            )}
          </div>
        ) : (
          <ul className="mt-2.5 flex flex-col gap-2.5">
            {rows.map((m, i) => {
              const t = MATERIAL_TYPE[m.material_type];
              return (
                <li key={m.id} className="rise" style={{ "--i": i % PAGE_SIZE } as React.CSSProperties}>
                  <Link href={`/materials/${m.id}`} className={`${card} lift block p-3.5`}>
                    <div className="flex gap-3">
                      <span className="flex h-14 w-[46px] shrink-0 items-center justify-center rounded-xl bg-surface-2"><Icon icon={t.icon} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold leading-tight">{m.title}</p>
                        <p className="mt-0.5 text-xs text-text-2">{m.course_code} · {m.course_title}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1 text-[11px] font-semibold">
                          <span className="rounded-full bg-surface-2 px-2 py-0.5">{t.label}</span>
                          <span className="rounded-full bg-surface-2 px-2 py-0.5">{m.level}L</span>
                          {m.academic_session && <span className="rounded-full bg-surface-2 px-2 py-0.5">{m.academic_session}</span>}
                          {m.is_verified
                            ? <span className="inline-flex items-center gap-0.5 rounded-full bg-mint px-2 py-0.5 text-success"><Icon icon={CheckmarkBadge02Icon} size={12} />Verified</span>
                            : <span className="rounded-full bg-[#FFF4E0] px-2 py-0.5 text-[#8A5E10]">Student upload</span>}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EDF1F3] pt-2.5 text-xs text-text-2">
                      <span>Added {dateFmt.format(new Date(m.created_at))}</span>
                      <span className="flex items-center gap-1"><Icon icon={ThumbsUpIcon} size={14} />{m.useful_count} found useful</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {rows.length < total && (
          params.n < MAX_SHOWN ? (
            <Link scroll={false} replace href={`/library${toSearch({ ...params, n: params.n + PAGE_SIZE })}`}
              className={`${card} mt-3.5 flex h-[50px] items-center justify-center !rounded-full font-semibold`}>Load more</Link>
          ) : (
            <p className="mt-3.5 text-center text-sm text-text-2">Showing the first {MAX_SHOWN}. Add a filter or search term to narrow it down.</p>
          )
        )}
      </LibraryControls>
    </>
  );
}
