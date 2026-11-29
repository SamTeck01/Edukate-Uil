import Link from "next/link";
import { UserMultiple02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StudentsList, type StudentRow } from "@/features/admin/students-list";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";
const PAGE = 25;
const LEVELS = [100, 200, 300, 400, 500];
const uuid = /^[0-9a-f-]{36}$/i;

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; dept?: string; level?: string; joined?: string; page?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await getStaff();
  if (!profile) return null;
  const q = (sp.q ?? "").slice(0, 80);
  const dept = uuid.test(sp.dept ?? "") ? sp.dept! : null;
  const level = LEVELS.includes(Number(sp.level)) ? Number(sp.level) : null;
  const joined7 = sp.joined === "7";
  const page = Math.max(0, Number(sp.page) || 0);
  const [res, depts] = await Promise.all([
    supabase.rpc("admin_students", { p_q: q, p_dept: dept, p_level: level, p_limit: joined7 ? 100 : PAGE, p_offset: joined7 ? 0 : page * PAGE }),
    supabase.from("departments").select("id, name").order("name"),
  ]);
  let data = res.data ?? [];
  if (joined7) data = data.filter((r) => Date.parse(r.joined_at) >= Date.now() - 7 * 864e5);
  const total = joined7 ? data.length : (data[0]?.total ?? 0);
  const rows: StudentRow[] = data.map((r) => ({
    id: r.id, name: r.full_name, email: r.email, confirmed: r.email_confirmed, department: r.department, level: r.level, role: r.role,
    joinedAt: r.joined_at, suspended: !!r.suspended_at, uploads: r.uploads, reports: r.reports,
  }));
  const qs = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (dept) u.set("dept", dept); if (level) u.set("level", String(level)); if (p) u.set("page", String(p)); return `/admin/students?${u}`; };
  const field = "h-11 rounded-[14px] border-[1.5px] border-white bg-white px-3 text-sm shadow-card outline-none focus:border-lime";
  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">Students</h1>
      <p className="mb-5 text-text-2">{total} {joined7 ? "joined in the last 7 days" : "accounts"}. Private study data (chats, quiz answers, progress) is never shown here.</p>
      <form action="/admin/students" className="mb-5 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search name or email" className={`${field} min-w-[220px] flex-1`} />
        <select name="dept" defaultValue={dept ?? ""} aria-label="Department" className={field}><option value="">All departments</option>{(depts.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select name="level" defaultValue={level ?? ""} aria-label="Level" className={field}><option value="">All levels</option>{LEVELS.map((l) => <option key={l} value={l}>{l}L</option>)}</select>
        <button className="min-h-11 rounded-full bg-ink px-6 text-sm font-semibold text-white">Search</button>
      </form>
      {res.error ? <ErrorState message="We couldn’t load students. Try again." /> :
        rows.length === 0 ? <EmptyState icon={UserMultiple02Icon} title="No students match" description="Try a different name, email or filter." action={{ label: "Clear filters", href: "/admin/students" }} /> :
        <StudentsList rows={rows} isAdmin={profile.role === "admin"} />}
      {!joined7 && total > PAGE && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          {page > 0 && <Link href={qs(page - 1)} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-semibold shadow-card">Previous</Link>}
          <span className="text-text-2">Page {page + 1} of {Math.ceil(total / PAGE)}</span>
          {(page + 1) * PAGE < total && <Link href={qs(page + 1)} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-semibold shadow-card">Next</Link>}
        </div>
      )}
    </>
  );
}
