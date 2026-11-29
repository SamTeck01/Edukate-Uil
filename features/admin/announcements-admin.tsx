"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { archiveAnnouncement, createAnnouncement } from "./announcements-actions";
import { announcementSchema, LEVELS } from "./announcements-schema";

export type AnnRow = {
  id: string; title: string; body: string; audience: string; audienceLabel: string; status: string;
  scheduledFor: string | null; sentAt: string | null; recipients: number; createdAt: string;
};
export type Dept = { id: string; name: string };

const field = "h-12 w-full rounded-[14px] border-[1.5px] border-[#E2E8EB] bg-white px-3 text-base";
const fmt = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).format(new Date(iso));
const STATUS: Record<string, string> = { sent: "Sent", scheduled: "Scheduled", archived: "Archived" };

export function AnnouncementsAdmin({ rows, departments }: { rows: AnnRow[]; departments: Dept[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const busy = useRef(false); // synchronous double-submit guard
  const [audience, setAudience] = useState<"all" | "department" | "level">("all");
  const [schedule, setSchedule] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const parsed = announcementSchema.safeParse({
      title: f.get("title"), body: f.get("body"), audience,
      departmentId: audience === "department" ? (f.get("department") as string) || null : null,
      level: audience === "level" && f.get("level") ? Number(f.get("level")) : null,
      scheduledLocal: schedule ? (f.get("when") as string) || null : null,
    });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (schedule && !parsed.data.scheduledLocal) { setError("Pick a date and time."); return; }
    setError(null);
    busy.current = true;
    start(async () => {
      const r = await createAnnouncement(parsed.data);
      busy.current = false;
      if (!r.ok) { setError(r.error); return; }
      toast.success(r.sent ? `Announcement sent to ${r.recipients} ${r.recipients === 1 ? "student" : "students"}.` : "Announcement scheduled.");
      form.reset(); setAudience("all"); setSchedule(false);
      router.refresh();
    });
  }

  function archive(id: string) {
    if (busy.current) return;
    busy.current = true;
    start(async () => {
      const r = await archiveAnnouncement(id);
      busy.current = false;
      if (r.ok) { toast.success("Announcement archived."); router.refresh(); } else toast.error(r.error);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <form onSubmit={submit} noValidate aria-label="New announcement" className="space-y-3 rounded-[24px] bg-white p-5 shadow-card self-start">
        <h2 className="text-lg font-semibold">New announcement</h2>
        <label className="block text-sm font-semibold">Title
          <input name="title" maxLength={120} className={`${field} mt-1 font-normal`} placeholder="e.g. Exam timetable released" />
        </label>
        <label className="block text-sm font-semibold">Message
          <textarea name="body" maxLength={1000} rows={4} className={`${field} mt-1 h-auto py-2 font-normal`} placeholder="What should students know?" />
        </label>
        <label className="block text-sm font-semibold">Audience
          <select value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)} className={`${field} mt-1 font-normal`}>
            <option value="all">Everyone</option><option value="department">A department</option><option value="level">A level</option>
          </select>
        </label>
        {audience === "department" && (
          <label className="block text-sm font-semibold">Department
            <select name="department" defaultValue="" className={`${field} mt-1 font-normal`}>
              <option value="" disabled>Choose a department</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        )}
        {audience === "level" && (
          <label className="block text-sm font-semibold">Level
            <select name="level" defaultValue="" className={`${field} mt-1 font-normal`}>
              <option value="" disabled>Choose a level</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l} level</option>)}
            </select>
          </label>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} className="size-5" />Schedule for later
        </label>
        {schedule && (
          <label className="block text-sm font-semibold">Send at (Lagos time)
            <input name="when" type="datetime-local" className={`${field} mt-1 font-normal`} />
          </label>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <button type="submit" disabled={pending} className="min-h-12 w-full rounded-full bg-lime px-6 font-semibold text-ink disabled:opacity-60">
          {pending ? "Sending…" : schedule ? "Schedule announcement" : "Send now"}
        </button>
      </form>

      <section aria-label="History">
        <h2 className="mb-3 text-lg font-semibold">History</h2>
        {rows.length === 0 ? (
          <div className="rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
            <p className="font-semibold">No announcements yet</p>
            <p className="mt-1 text-sm text-text-2">Write your first one with the form. Students see it in their notifications.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((a) => (
              <li key={a.id} data-announcement={a.title} className="rounded-[24px] bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{a.title}</p>
                    <p className="text-sm text-text-2">{a.audienceLabel} · {a.status === "scheduled" && a.scheduledFor ? `sends ${fmt(a.scheduledFor)}` : a.sentAt ? `sent ${fmt(a.sentAt)} · ${a.recipients} recipients` : `created ${fmt(a.createdAt)}`}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${a.status === "sent" ? "bg-mint text-mint-fg" : "bg-mist"}`}>{STATUS[a.status] ?? a.status}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-2">{a.body}</p>
                {a.status !== "archived" && (
                  <button type="button" disabled={pending} onClick={() => archive(a.id)} className="mt-3 min-h-11 rounded-full bg-mist px-4 text-sm font-semibold disabled:opacity-60">
                    {a.status === "scheduled" ? "Cancel and archive" : "Archive"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
