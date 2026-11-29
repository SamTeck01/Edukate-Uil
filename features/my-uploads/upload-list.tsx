"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowUpRight01Icon, CheckmarkBadge01Icon, Clock01Icon, Edit02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Tabs } from "@/components/ui/tabs";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import type { Enums } from "@/lib/supabase/types";

export type Upload = {
  id: string; title: string; code: string; type: Enums<"material_type">; status: Enums<"material_status">;
  createdAt: string; updatedAt: string; feedback: string | null; useful: number;
};
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const BADGE: Record<Upload["status"], { label: string; cls: string }> = {
  needs_correction: { label: "Needs correction", cls: "bg-[#FFF4E0] text-[#8A5E10]" },
  pending: { label: "Pending review", cls: "bg-surface-2 text-text-3" },
  approved: { label: "Approved", cls: "bg-mint text-success" },
  rejected: { label: "Rejected", cls: "bg-danger-soft text-danger" },
};

export function UploadList({ uploads, saved }: { uploads: Upload[]; saved: boolean }) {
  const [tab, setTab] = useState("all");
  useEffect(() => {
    if (!saved) return;
    toast.success("Resubmitted for review");
    window.history.replaceState(window.history.state, "", "/my-uploads");
  }, [saved]);
  const n = (s: string) => uploads.filter((u) => u.status === s).length;
  const shown = tab === "all" ? uploads : uploads.filter((u) => u.status === tab);

  return (
    <>
      <div className="-mr-[18px] mt-4 overflow-x-auto pr-[18px] [scrollbar-width:none]">
        <Tabs label="Filter by status" className="w-max" value={tab} onChange={setTab} options={[
          { value: "all", label: `All ${uploads.length}` }, { value: "pending", label: `Pending ${n("pending")}` },
          { value: "approved", label: `Approved ${n("approved")}` }, { value: "needs_correction", label: `Fix ${n("needs_correction")}` },
          { value: "rejected", label: `Rejected ${n("rejected")}` },
        ]} />
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 rounded-[20px] bg-white p-5 text-center text-sm text-text-2">No uploads with this status.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {shown.map((u, i) => {
            const b = BADGE[u.status];
            const head = (
              <div className="flex items-center justify-between text-xs">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${b.cls}`}>
                  {u.status === "pending" && <Icon icon={Clock01Icon} size={13} />}{u.status === "approved" && <Icon icon={CheckmarkBadge01Icon} size={13} />}{b.label}
                </span>
                <span className="text-text-2">{dateFmt.format(new Date(u.status === "pending" ? u.updatedAt : u.createdAt))}</span>
              </div>
            );
            const meta = `${u.code} · ${MATERIAL_TYPE[u.type].label}`;
            return (
              <li key={u.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
                {u.status === "approved" ? (
                  <Link href={`/materials/${u.id}`} className="lift block rounded-[22px] bg-white p-4 shadow-card">
                    {head}
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="min-w-0 flex-1"><p className="font-semibold">{u.title}</p><p className="text-xs text-text-2">{u.code} · {u.useful} found useful</p></div>
                      <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full border border-line"><Icon icon={ArrowUpRight01Icon} size={15} className="nudge" /></span>
                    </div>
                  </Link>
                ) : (
                  <div className="rounded-[22px] bg-white p-4 shadow-card">
                    {head}
                    <p className="mt-2.5 font-semibold">{u.title}</p>
                    <p className="text-xs text-text-2">{u.status === "pending" ? `${u.code} · not visible in the library yet` : meta}</p>
                    {u.status === "needs_correction" && (
                      <>
                        {u.feedback && <p className="mt-2.5 rounded-2xl bg-[#FFF8EC] p-3 text-sm text-text-4"><b className="font-semibold text-ink">Reviewer:</b> {u.feedback}</p>}
                        <Link href={`/my-uploads/${u.id}/edit`} className="mt-3 inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white"><Icon icon={Edit02Icon} size={16} />Edit and resubmit</Link>
                      </>
                    )}
                    {u.status === "rejected" && <p className="mt-2.5 text-sm text-text-3">{u.feedback ? <>Reason: {u.feedback}</> : "No reason was given."}</p>}
                    {u.status === "pending" && (
                      <div className="mt-2.5 flex gap-3 text-sm">
                        <Link href={`/materials/${u.id}`} className="inline-flex min-h-11 items-center font-semibold underline">View submission</Link>
                        <Link href={`/my-uploads/${u.id}/edit`} className="inline-flex min-h-11 items-center font-semibold underline">Edit details</Link>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
