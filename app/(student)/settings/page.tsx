import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { SettingsView, type Prefs } from "@/features/settings/settings-view";
import { ErrorState } from "@/components/ui/error-state";
import { GoalCard } from "@/features/settings/goal-card";

export const metadata = { title: "Settings — edukate" };

const DEFAULTS: Prefs = { notify_upload_updates: true, notify_new_materials: true, notify_exam: true, notify_flashcards: false, notify_daily: false };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/settings");
  const [s, p, d] = await Promise.all([
    supabase.from("user_settings").select("notify_upload_updates, notify_new_materials, notify_exam, notify_flashcards, notify_daily, weekly_goal").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("full_name, level, departments(name)").eq("id", user.id).single(),
    supabase.from("deletion_requests").select("user_id").eq("user_id", user.id).eq("status", "pending").maybeSingle(),
  ]);
  return (
    <>
      <BackHeader title="Settings" />
      {s.error || p.error || d.error ? (
        <ErrorState message="We couldn’t load your settings. Refresh the page to try again." />
      ) : (
        <>
        <GoalCard goal={s.data?.weekly_goal ?? null} />
        <SettingsView
          prefs={{ ...DEFAULTS, ...(s.data ?? {}) }}
          account={{ name: p.data.full_name ?? "", email: user.email ?? "", academic: [p.data.departments?.name, p.data.level ? `${p.data.level} level` : null].filter(Boolean).join(" · ") }}
          deletionRequested={!!d.data}
        />
        </>
      )}
    </>
  );
}
