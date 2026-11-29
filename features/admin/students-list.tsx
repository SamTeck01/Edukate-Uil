"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { changeRole, resendVerification, setSuspended, type ActionResult } from "./insights-actions";

export type StudentRow = {
  id: string; name: string; email: string; confirmed: boolean; department: string | null; level: number | null;
  role: "student" | "moderator" | "admin"; joinedAt: string; suspended: boolean; uploads: number; reports: number;
};

const btn = "min-h-11 rounded-full px-4 text-sm font-semibold";

export function StudentsList({ rows, isAdmin }: { rows: StudentRow[]; isAdmin: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<string | null>(null);

  const run = (p: Promise<ActionResult>, ok: string) => {
    if (pending) return;
    start(async () => { const r = await p; if (r.ok) { toast.success(ok); router.refresh(); } else toast.error(r.error); });
  };

  return (
    <ul className="space-y-3">
      {rows.map((s) => (
        <li key={s.id} data-student={s.id} className="rounded-[24px] bg-white p-5 shadow-card">
          <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{s.name || "Unnamed"}</span>
              <span className="block truncate text-sm text-text-2">{s.email}</span>
            </span>
            <span className="flex shrink-0 gap-1.5 text-xs font-bold">
              {s.suspended && <span className="rounded-full bg-[#FDECEA] px-2.5 py-1 text-[#B42318]">Suspended</span>}
              {s.role !== "student" && <span className="rounded-full bg-mist px-2.5 py-1 capitalize">{s.role}</span>}
            </span>
          </button>
          {open === s.id && (
            <div className="mt-3 border-t border-[#EDF1F3] pt-3">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                <div><dt className="text-text-2">Department</dt><dd className="font-medium">{s.department ?? "—"}</dd></div>
                <div><dt className="text-text-2">Level</dt><dd className="font-medium">{s.level ? `${s.level}L` : "—"}</dd></div>
                <div><dt className="text-text-2">Joined</dt><dd className="font-medium">{new Date(s.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
                <div><dt className="text-text-2">Uploads</dt><dd className="font-medium">{s.uploads}</dd></div>
                <div><dt className="text-text-2">Reports filed</dt><dd className="font-medium">{s.reports}</dd></div>
                <div><dt className="text-text-2">Email</dt><dd className="font-medium">{s.confirmed ? "Verified" : "Not verified"}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {(s.role === "student" || isAdmin) && (
                  <button type="button" disabled={pending} onClick={() => run(setSuspended({ userId: s.id, suspend: !s.suspended }), s.suspended ? "Account restored." : "Account suspended.")}
                    className={`${btn} ${s.suspended ? "bg-lime text-ink" : "bg-ink text-white"} disabled:opacity-60`}>{s.suspended ? "Unsuspend" : "Suspend"}</button>
                )}
                {!s.confirmed && <button type="button" disabled={pending} onClick={() => run(resendVerification({ userId: s.id }), "Verification email sent.")} className={`${btn} bg-mist disabled:opacity-60`}>Resend verification</button>}
                {isAdmin && (
                  <label className="flex items-center gap-2 text-sm font-semibold">Role
                    <select defaultValue={s.role} disabled={pending} aria-label={`Role for ${s.name}`} onChange={(e) => run(changeRole({ userId: s.id, role: e.target.value }), "Role updated.")} className="h-11 rounded-[14px] border-[1.5px] border-[#E2E8EB] bg-white px-3 text-sm">
                      <option value="student">Student</option><option value="moderator">Moderator</option><option value="admin">Admin</option>
                    </select>
                  </label>
                )}
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
