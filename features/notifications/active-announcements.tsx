import { Megaphone01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";

/** Active (sent, not archived) announcements aimed at the signed-in student; RLS filters by audience. Renders nothing when there are none. */
export async function ActiveAnnouncements({ limit = 3 }: { limit?: number }) {
  const supabase = await createClient();
  await supabase.rpc("deliver_due_announcements"); // delivers any scheduled announcement that is now due
  const { data } = await supabase.from("announcements").select("id, title, body, sent_at").eq("status", "sent")
    .gte("sent_at", new Date(Date.now() - 14 * 864e5).toISOString()).order("sent_at", { ascending: false }).limit(limit);
  if (!data?.length) return null;
  return (
    <section aria-label="Announcements" className="mb-4 space-y-2.5">
      {data.map((a) => (
        <div key={a.id} data-announcement-card={a.title} className="flex gap-3 rounded-[24px] bg-white p-4 shadow-card">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal text-teal-fg"><Icon icon={Megaphone01Icon} size={20} /></span>
          <div className="min-w-0">
            <p className="break-words font-semibold">{a.title}</p>
            <p className="whitespace-pre-wrap break-words text-sm text-text-2">{a.body}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
