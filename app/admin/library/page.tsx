import { LibraryAdmin, type LibRow } from "@/features/admin/library-admin";
import { PAGE_SIZE } from "@/features/admin/library-schema";
import { ErrorState } from "@/components/ui/error-state";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";
export const metadata = { title: "Library · Admin · edukate" };

const STATUSES = ["approved", "pending", "needs_correction", "rejected"] as const;
const TYPES = ["lecture_note", "slides", "past_question", "handout", "practical", "other"] as const;
type Sp = { q?: string; course?: string; type?: string; status?: string; verified?: string; page?: string };

export default async function AdminLibraryPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const { supabase, profile } = await getStaff();
  if (!profile) return null; // layout renders the 403
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const uuid = /^[0-9a-f-]{36}$/;

  let query = supabase.from("materials")
    .select("id, title, description, course_id, material_type, academic_session, status, is_verified, download_allowed, file_name, file_size, created_at, deleted_at, courses(code, title)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const status = sp.status ?? "";
  if (status === "deleted") query = query.not("deleted_at", "is", null);
  else {
    query = query.is("deleted_at", null);
    if ((STATUSES as readonly string[]).includes(status)) query = query.eq("status", status as (typeof STATUSES)[number]);
  }
  if (sp.course && uuid.test(sp.course)) query = query.eq("course_id", sp.course);
  if (sp.type && (TYPES as readonly string[]).includes(sp.type)) query = query.eq("material_type", sp.type as (typeof TYPES)[number]);
  if (sp.verified === "yes") query = query.eq("is_verified", true);
  if (sp.verified === "no") query = query.eq("is_verified", false);
  const q = (sp.q ?? "").trim().replace(/[%_,()\\]/g, " ").slice(0, 80);
  if (q) query = query.ilike("title", `%${q}%`);

  const [{ data, count, error }, courses] = await Promise.all([query, supabase.from("courses").select("id, code, title").order("code")]);
  if (error || courses.error) {
    return <><h1 className="text-[34px] font-medium tracking-[-0.035em]">Library</h1><div className="mt-6"><ErrorState message="We couldn’t load the library. Check your connection and try again." /></div></>;
  }
  const rows: LibRow[] = (data ?? []).map((m) => ({
    id: m.id, title: m.title, description: m.description ?? "", courseId: m.course_id, courseCode: m.courses?.code ?? "—", materialType: m.material_type,
    session: m.academic_session ?? "", status: m.status, verified: m.is_verified, download: m.download_allowed, fileName: m.file_name,
    sizeMb: Math.round((m.file_size / 1048576) * 10) / 10, createdAt: m.created_at, deleted: !!m.deleted_at,
  }));
  return (
    <LibraryAdmin rows={rows} total={count ?? 0} page={page} isAdmin={profile.role === "admin"}
      courses={(courses.data ?? []).map((c) => ({ id: c.id, code: c.code, title: c.title }))}
      filters={{ q: sp.q ?? "", course: sp.course ?? "", type: sp.type ?? "", status, verified: sp.verified ?? "" }} />
  );
}
