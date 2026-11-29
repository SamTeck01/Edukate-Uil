import Link from "next/link";
import { CheckmarkBadge01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ReportsList, type ReportRow } from "@/features/admin/reports-list";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";

const STATUS = ["open", "resolved", "all"] as const;
const KIND = [["all", "All types"], ["material", "Material reports"], ["feedback", "Feedback reports"]] as const;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string }> }) {
  const sp = await searchParams;
  const status = (STATUS as readonly string[]).includes(sp.status ?? "") ? sp.status! : "open";
  const kind = KIND.some(([k]) => k === sp.kind) ? sp.kind! : "all";
  const { supabase, profile } = await getStaff();
  if (!profile) return null;
  const { data, error } = await supabase.rpc("admin_reports", { p_status: status, p_kind: kind });
  const href = (s: string, k: string) => `/admin/reports?status=${s}&kind=${k}`;
  const pill = (on: boolean) => `inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-white text-text-3 shadow-card"}`;
  const rows: ReportRow[] = (data ?? []).map((r) => ({
    kind: r.kind as "material" | "feedback", id: r.id, materialId: r.material_id, materialTitle: r.material_title, reporter: r.reporter_name ?? "A student",
    reason: r.reason, details: r.details, resolved: r.resolved, note: r.resolution_note, createdAt: r.created_at,
  }));
  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">Reports</h1>
      <p className="mb-5 text-text-2">Material problems students have reported. Flagged Buhari answers aren’t available yet.</p>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filters">
        {STATUS.map((s) => <Link key={s} href={href(s, kind)} aria-current={s === status ? "true" : undefined} className={pill(s === status)}>{s[0].toUpperCase() + s.slice(1)}</Link>)}
        <span className="mx-1 w-px bg-[#E2E8EB]" />
        {KIND.map(([k, l]) => <Link key={k} href={href(status, k)} aria-current={k === kind ? "true" : undefined} className={pill(k === kind)}>{l}</Link>)}
      </div>
      {error ? <ErrorState message="We couldn’t load reports. Try again." /> :
        rows.length === 0 ? <EmptyState icon={CheckmarkBadge01Icon} title={status === "open" ? "No open reports" : "No reports here"} description={status === "open" ? "Nothing needs your attention right now." : "Try a different filter."} action={status === "open" ? undefined : { label: "Show open reports", href: href("open", "all") }} /> :
        <ReportsList rows={rows} />}
    </>
  );
}
