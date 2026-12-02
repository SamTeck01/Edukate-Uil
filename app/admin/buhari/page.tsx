import { CheckmarkBadge01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ReindexButton } from "@/features/admin/reindex-button";
import { getStaff } from "@/lib/supabase/staff";

export const maxDuration = 300; // scanned PDFs are read with OCR in the background after this response
export const dynamic = "force-dynamic";
export const metadata = { title: "Buhari health · Admin · edukate" };

type Health = {
  chats_7: number; chats_30: number; questions_7: number; questions_30: number; answers_7: number; answers_30: number;
  uncited_7: number; uncited_30: number; top: { id: string; title: string; questions: number }[];
};
const card = "rounded-[24px] bg-white p-5 shadow-card";
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

export default async function BuhariHealthPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null;
  const [h, u] = await Promise.all([supabase.rpc("admin_buhari_health"), supabase.rpc("admin_unindexed_materials")]);
  const head = <><h1 className="text-[34px] font-medium tracking-[-0.035em]">Buhari health</h1><p className="mb-5 text-text-2">Aggregate counts only. Student chats are private and never shown here.</p></>;
  if (h.error || !h.data) return <>{head}<ErrorState message="We couldn’t load Buhari health. Try again." /></>;
  const d = h.data as unknown as Health;
  const rows = [
    { label: "Chats started", a: d.chats_7, b: d.chats_30 },
    { label: "Questions asked", a: d.questions_7, b: d.questions_30 },
    { label: "Answers given", a: d.answers_7, b: d.answers_30 },
    { label: "Answers without a page citation", a: d.uncited_7, b: d.uncited_30, note: `${pct(d.uncited_7, d.answers_7)} / ${pct(d.uncited_30, d.answers_30)} of answers` },
  ];
  return (
    <>
      {head}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-testid="buhari-stats">
        {rows.map((r) => (
          <div key={r.label} className={card}>
            <p className="text-sm text-text-2">{r.label}</p>
            <p className="mt-1 text-[28px] font-medium tracking-[-0.03em]">{r.a} <span className="text-base font-normal text-text-2">last 7 days</span></p>
            <p className="text-sm text-text-2">{r.b} in the last 30 days</p>
            {r.note && <p className="mt-1 text-xs text-text-2">{r.note}</p>}
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-text-2">Fallback and error rates, “not in material” rate and AI cost aren’t logged yet, so they aren’t shown.</p>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Most-asked materials (30 days)</h2>
      {d.top.length === 0 ? <div className={`${card} text-sm text-text-2`}>No questions in the last 30 days.</div> : (
        <ol className={`${card} space-y-2`}>{d.top.map((t) => <li key={t.id} className="flex justify-between gap-3 text-sm"><span className="truncate font-medium">{t.title}</span><span className="shrink-0 text-text-2">{t.questions} questions</span></li>)}</ol>
      )}

      <h2 className="mb-3 mt-8 text-lg font-semibold">Materials Buhari can’t read yet</h2>
      {u.error ? <ErrorState message="We couldn’t load the unindexed materials. Try again." /> :
        (u.data ?? []).length === 0 ? <EmptyState icon={CheckmarkBadge01Icon} title="Every approved material is indexed" description="Nothing needs re-indexing right now." /> : (
        <ul className="space-y-3">
          {(u.data ?? []).map((m) => (
            <li key={m.id} data-unindexed={m.id} className={`${card} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="truncate font-semibold">{m.title}</p>
                <p className="text-sm text-text-2">{m.course_code} · {m.ingest_status}{m.ingest_error ? ` · ${m.ingest_error}` : ""}</p>
              </div>
              <ReindexButton id={m.id} title={m.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
