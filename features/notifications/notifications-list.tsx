"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert02Icon, BookOpen01Icon, CheckmarkCircle02Icon, Megaphone01Icon, Notification01Icon, Upload04Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/client";

type Row = { id: string; type: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };

/** Generic icon + tint per notification type; unknown types fall back to a bell. */
const KIND: Record<string, { icon: IconSvgElement; bg: string }> = {
  upload_approved: { icon: CheckmarkCircle02Icon, bg: "#DFF3E3" },
  upload_correction: { icon: Upload04Icon, bg: "#FCE9DD" },
  upload_rejected: { icon: Alert02Icon, bg: "#FDECEC" },
  new_material: { icon: BookOpen01Icon, bg: "#DFF3E3" },
  announcement: { icon: Megaphone01Icon, bg: "#DDEFEF" },
};
const fallback = { icon: Notification01Icon, bg: "#DDEFEF" };

const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(d);
function when(iso: string) {
  const d = new Date(iso);
  if (day(d) === day(new Date())) return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).format(d).toUpperCase();
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(d);
}

export function NotificationsList() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(false); setRows(null);
    const { data, error: e } = await createClient().from("notifications")
      .select("id, type, title, body, link, read_at, created_at").order("created_at", { ascending: false }).limit(100);
    if (e) setError(true); else setRows(data as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function markRead(ids: string[]) {
    const now = new Date().toISOString();
    setRows((r) => r && r.map((x) => (ids.includes(x.id) ? { ...x, read_at: x.read_at ?? now } : x)));
    const { error: e } = await createClient().from("notifications").update({ read_at: now }).in("id", ids).is("read_at", null);
    if (e) { void load(); return; }
    router.refresh(); // header bell count comes from the layout
  }

  async function open(n: Row) {
    if (!n.read_at) await markRead([n.id]);
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    if (!rows || busy) return;
    setBusy(true);
    await markRead(rows.filter((r) => !r.read_at).map((r) => r.id));
    setBusy(false);
  }

  if (error) return <ErrorState message="We couldn't load your notifications. Check your connection and try again." onRetry={load} />;
  if (!rows) return <SkeletonList rows={4} label="Loading notifications" />;
  if (rows.length === 0) return <EmptyState icon={Notification01Icon} title="You're all caught up" description="Updates on your uploads and new materials will show up here." action={{ label: "Browse the library", href: "/library" }} />;

  const unread = rows.filter((r) => !r.read_at).length;
  const today = rows.filter((r) => day(new Date(r.created_at)) === day(new Date()));
  const earlier = rows.filter((r) => !today.includes(r));

  const group = (label: string, items: Row[]) => items.length > 0 && (
    <section aria-label={label}>
      <p className="mb-2 mt-5 text-[13px] font-semibold text-text-2">{label}</p>
      <ul className="flex flex-col gap-2">
        {items.map((n, i) => {
          const k = KIND[n.type] ?? fallback;
          return (
            <li key={n.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
              <button type="button" onClick={() => open(n)} className={`flex min-h-11 w-full gap-3 rounded-[20px] bg-white p-3.5 text-left shadow-card active:scale-[0.99] ${n.read_at ? "border-[1.5px] border-transparent" : "border-[1.5px] border-[#CFEFB4]"}`}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ background: k.bg }}><Icon icon={k.icon} size={20} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{n.title}</span>
                  {n.body && <span className="block text-[13px] text-text-2">{n.body}</span>}
                  <span className="mt-1 block text-xs text-text-3">{when(n.created_at)}</span>
                </span>
                <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full bg-lime transition-opacity duration-[var(--dur-base)] ${n.read_at ? "opacity-0" : ""}`} style={{ transitionDelay: n.read_at ? `${i * 40}ms` : undefined }} />{!n.read_at && <span className="sr-only">Unread</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-2" aria-live="polite">{unread > 0 ? `${unread} unread` : "All read"}</p>
        <button type="button" onClick={markAll} disabled={unread === 0 || busy} className="min-h-11 px-2 text-sm font-semibold text-[#2F7A47] disabled:opacity-40">Mark all as read</button>
      </div>
      {group("Today", today)}
      {group("Earlier", earlier)}
    </div>
  );
}
