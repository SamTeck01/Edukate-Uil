import Link from "next/link";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { Analytics01Icon } from "@hugeicons/core-free-icons";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";

type Overview = {
  pending: number; open_reports: number; new_students: number; buhari_questions: number;
  daily: { day: string; count: number }[]; top: { id: string; title: string; opens: number }[];
  recent: { kind: string; text: string; at: string; link: string }[];
};

const card = "rounded-[24px] bg-white p-5 shadow-card";
const dayLabel = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function AdminOverviewPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null;
  const { data, error } = await supabase.rpc("admin_overview");
  if (error || !data) return <><h1 className="mb-6 text-[34px] font-medium tracking-[-0.035em]">Overview</h1><ErrorState message="We couldn’t load the overview. Try again." /></>;
  const o = data as unknown as Overview;
  const stats = [
    { label: "Pending uploads", value: o.pending, href: "/admin/review", id: "pending" },
    { label: "Open reports", value: o.open_reports, href: "/admin/reports?status=open", id: "reports" },
    { label: "New students (7 days)", value: o.new_students, href: "/admin/students?joined=7", id: "students" },
    { label: "Buhari questions (7 days)", value: o.buhari_questions, href: "/admin/buhari", id: "buhari" },
  ];
  const max = Math.max(1, ...o.daily.map((d) => d.count));
  const total = o.daily.reduce((a, d) => a + d.count, 0);
  const W = 560, H = 160, bw = W / o.daily.length;
  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">Overview</h1>
      <p className="mb-6 text-text-2">Hi {profile.full_name.split(/\s+/)[0]}, here’s what needs attention.</p>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.id} href={s.href} data-stat={s.id} className={`${card} block min-h-[44px] transition-transform hover:-translate-y-0.5`}>
            <p className="text-sm font-medium text-text-2">{s.label}</p>
            <p className="mt-2 text-[34px] font-semibold leading-none tracking-[-0.03em]" data-value>{s.value}</p>
          </Link>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className={card} aria-labelledby="opened-h">
          <h2 id="opened-h" className="text-lg font-semibold">Materials opened per day</h2>
          <p className="text-sm text-text-2">Last 14 days · {total} opens</p>
          {total === 0 ? (
            <p className="mt-6 text-sm text-text-2">No materials opened in the last 14 days yet.</p>
          ) : (
            <>
              <svg viewBox={`0 0 ${W} ${H + 22}`} className="mt-4 w-full" role="img" aria-label={`Bar chart: materials opened per day over the last 14 days, ${total} in total. A table with the same numbers follows.`}>
                {o.daily.map((d, i) => {
                  const h = Math.round((d.count / max) * H);
                  return (
                    <g key={d.day}>
                      <rect x={i * bw + 4} y={H - h} width={bw - 8} height={Math.max(h, d.count ? 2 : 0)} rx={4} fill="#6BD12A"><title>{`${dayLabel(d.day)}: ${d.count}`}</title></rect>
                      {i % 2 === 0 && <text x={i * bw + bw / 2} y={H + 16} textAnchor="middle" fontSize="10" fill="#8D958F">{dayLabel(d.day)}</text>}
                    </g>
                  );
                })}
              </svg>
              <details className="mt-3 text-sm">
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">View as table</summary>
                <table className="w-full text-left" data-testid="daily-table">
                  <thead><tr><th className="py-1 font-medium text-text-2">Day</th><th className="py-1 font-medium text-text-2">Opens</th></tr></thead>
                  <tbody>{o.daily.map((d) => <tr key={d.day}><td className="py-1">{dayLabel(d.day)}</td><td className="py-1">{d.count}</td></tr>)}</tbody>
                </table>
              </details>
            </>
          )}
        </section>
        <section className={card} aria-labelledby="top-h">
          <h2 id="top-h" className="text-lg font-semibold">Top materials</h2>
          <p className="mb-3 text-sm text-text-2">Most opened, last 14 days</p>
          {o.top.length === 0 ? <p className="text-sm text-text-2">Nothing opened yet.</p> : (
            <ol className="space-y-2">{o.top.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                <Link href={`/materials/${t.id}`} className="min-w-0 truncate font-medium hover:underline">{t.title}</Link>
                <span className="shrink-0 text-text-2">{t.opens}</span>
              </li>))}
            </ol>
          )}
        </section>
      </div>
      <section className={`${card} mt-4`} aria-labelledby="recent-h">
        <h2 id="recent-h" className="mb-3 text-lg font-semibold">Recent activity</h2>
        {o.recent.length === 0 ? <EmptyState icon={Analytics01Icon} title="No activity yet" description="Approvals, reports and signups will show up here." /> : (
          <ul className="divide-y divide-[#EDF1F3]">{o.recent.slice(0, 10).map((r, i) => (
            <li key={i}><Link href={r.link} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:underline"><span className="min-w-0 truncate">{r.text}</span><span className="shrink-0 text-text-2">{new Date(r.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></Link></li>
          ))}</ul>
        )}
      </section>
    </>
  );
}
