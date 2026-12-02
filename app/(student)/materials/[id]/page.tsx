import Link from "next/link";
import { Suspense } from "react";
import { BuhariPanel } from "@/features/buhari/buhari-panel";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ArrowLeft01Icon, CheckmarkBadge02Icon, Timer02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";
import { courseSlug } from "@/lib/format";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { MaterialActions } from "@/features/materials/material-actions";
import { ViewerSection } from "@/features/materials/viewer-section";

export const maxDuration = 300; // scanned PDFs are read with OCR in the background after this response
export const metadata = { title: "Material — edukate" };
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function MaterialPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const pageParam = Number((await searchParams).page);
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/materials/${id.data}`);

  // RLS: approved materials, the student's own uploads, or staff. Anything else looks like "not found".
  const { data: m, error } = await supabase.from("materials")
    .select("id, title, description, material_type, academic_session, created_at, is_verified, download_allowed, useful_count, mime_type, status, uploader_id, courses(code, title, level, semester, departments(name))")
    .eq("id", id.data).maybeSingle();
  if (error) throw new Error("Could not load this material");
  if (!m || !m.courses) notFound();

  const [progress, vote, contributor] = await Promise.all([
    supabase.from("material_progress").select("status, last_page").eq("student_id", user.id).eq("material_id", m.id).maybeSingle(),
    supabase.from("material_votes").select("material_id").eq("student_id", user.id).eq("material_id", m.id).maybeSingle(),
    supabase.rpc("material_contributor", { p_material: m.id }),
  ]);
  const c = m.courses;
  const t = MATERIAL_TYPE[m.material_type];
  const courseHref = `/courses/${courseSlug(c.code)}`;

  return (
    <div data-wide className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:items-start lg:gap-6">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5">
        <Link href={courseHref} aria-label={`Back to ${c.code}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-2">{c.code} · {t.label}</p>
          <h1 className="truncate text-base font-semibold">{m.title}</h1>
        </div>
        <Link href={`/focus?material=${m.id}`} aria-label="Start a focus session on this material" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-lime shadow-card"><Icon icon={Timer02Icon} /></Link>
      </div>

      {m.status !== "approved" && (
        <p role="status" className="mt-3 rounded-2xl bg-[#FFF4E0] px-3.5 py-2.5 text-sm font-semibold text-[#8A5E10]">Only you can see this — it’s {m.status.replace("_", " ")}.</p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
        {m.is_verified
          ? <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-success"><Icon icon={CheckmarkBadge02Icon} size={13} />Verified</span>
          : <span className="rounded-full bg-[#FFF4E0] px-2.5 py-1 text-[#8A5E10]">Student upload</span>}
        <span className="rounded-full bg-white px-2.5 py-1">{c.level}L · {c.semester === "first" ? "1st" : "2nd"} sem</span>
        {m.academic_session && <span className="rounded-full bg-white px-2.5 py-1">{m.academic_session}</span>}
      </div>

      <div className="mt-3">
        <ViewerSection materialId={m.id} startPage={Number.isInteger(pageParam) && pageParam > 0 ? pageParam : progress.data?.last_page ?? 1} canDownload={m.download_allowed} courseHref={courseHref} isPdf={m.mime_type === "application/pdf"} />
      </div>

      <MaterialActions materialId={m.id} title={m.title} canDownload={m.download_allowed} completed={progress.data?.status === "completed"} voted={!!vote.data} usefulCount={m.useful_count} />

      <section aria-labelledby="details-title" className="mt-5 rounded-[22px] bg-white p-4 shadow-card">
        <h2 id="details-title" className="text-base font-semibold">About this material</h2>
        {m.description && <p className="mt-1.5 text-sm text-text-3">{m.description}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
          <Detail label="Course"><Link href={courseHref} className="font-semibold underline">{c.code}</Link> · {c.title}</Detail>
          <Detail label="Department">{c.departments?.name ?? "—"}</Detail>
          <Detail label="Level & semester">{c.level} level · {c.semester} semester</Detail>
          <Detail label="Type">{t.label}</Detail>
          <Detail label="Session">{m.academic_session ?? "—"}</Detail>
          <Detail label="Added">{dateFmt.format(new Date(m.created_at))}</Detail>
          <Detail label="Contributor">{m.uploader_id === user.id ? "You" : contributor.data ?? "Edukate team"}</Detail>
          <Detail label="Status">{m.is_verified ? "Verified by a moderator" : "Student upload, reviewed"}</Detail>
        </dl>
      </section>
    </div>
      {/* Desktop: Buhari sits beside the reader, answering from this material */}
      <aside aria-label="Buhari" className="hidden lg:sticky lg:top-6 lg:block lg:max-h-[calc(100dvh-48px)] lg:overflow-y-auto lg:rounded-[24px] lg:bg-white/60 lg:p-4 lg:shadow-card">
        <p className="text-xs text-text-2">Buhari · answering from this material</p>
        <Suspense fallback={<p className="mt-3 text-sm text-text-2">Loading Buhari…</p>}>
          <BuhariPanel materialId={m.id} userId={user.id} tab="ask" />
        </Suspense>
      </aside>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-text-2">{label}</dt><dd>{children}</dd></div>;
}
