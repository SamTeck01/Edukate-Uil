import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { FocusTimer } from "@/features/focus/focus-timer";
import { ErrorState } from "@/components/ui/error-state";
import { weekStartLagos } from "@/lib/study/focus";

export const metadata = { title: "Focus — edukate" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function FocusPage({ searchParams }: { searchParams: Promise<{ material?: string }> }) {
  const { material } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/focus");
  const [s, m, w] = await Promise.all([
    supabase.from("user_settings").select("focus_minutes").eq("user_id", user.id).maybeSingle(),
    material && UUID.test(material) ? supabase.from("materials").select("id, title").eq("id", material).maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase.from("focus_sessions").select("minutes").eq("student_id", user.id).gte("started_at", weekStartLagos().toISOString()),
  ]);
  if (s.error || m.error || w.error) return <><BackHeader title="Focus" back="/dashboard" /><ErrorState message="We couldn’t load the focus timer. Refresh the page to try again." /></>;
  const weekMin = (w.data ?? []).reduce((n, r) => n + r.minutes, 0);
  return (
    <>
      <BackHeader title="Focus" back="/dashboard" />
      <FocusTimer defaultMinutes={s.data?.focus_minutes ?? 25} material={m.data} />
      <p className="mt-4 text-center text-sm text-text-2" data-testid="focus-week">{weekMin} minute{weekMin === 1 ? "" : "s"} focused this week</p>
    </>
  );
}
