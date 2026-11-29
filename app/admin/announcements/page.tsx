import { ErrorState } from "@/components/ui/error-state";
import { AnnouncementsAdmin, type AnnRow } from "@/features/admin/announcements-admin";
import { getStaff } from "@/lib/supabase/staff";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements · Admin · edukate" };

export default async function AnnouncementsPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null; // layout renders the 403
  await supabase.rpc("deliver_due_announcements"); // fire anything scheduled that is now due
  const [{ data, error }, { data: depts }] = await Promise.all([
    supabase.from("announcements").select("id, title, body, audience, department_id, level, status, scheduled_for, sent_at, recipients, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("departments").select("id, name").order("name"),
  ]);
  const deptName = new Map((depts ?? []).map((d) => [d.id, d.name]));
  const rows: AnnRow[] = (data ?? []).map((a) => ({
    id: a.id, title: a.title, body: a.body, audience: a.audience, status: a.status, scheduledFor: a.scheduled_for, sentAt: a.sent_at, recipients: a.recipients, createdAt: a.created_at,
    audienceLabel: a.audience === "all" ? "Everyone" : a.audience === "level" ? `${a.level} level` : deptName.get(a.department_id ?? "") ?? "A department",
  }));
  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">Announcements</h1>
      <p className="mb-5 text-text-2">Send an in-app notification to students. Scheduled times are in Lagos time.</p>
      {error ? <ErrorState message="We couldn’t load announcements. Try again." /> : <AnnouncementsAdmin rows={rows} departments={depts ?? []} />}
    </>
  );
}
