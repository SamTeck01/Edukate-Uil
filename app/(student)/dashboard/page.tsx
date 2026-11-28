import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Full dashboard is T1.6 (S06). Students who haven't finished or skipped onboarding go there first.
export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");
  const { data: profile } = await supabase.from("profiles").select("onboarded").eq("id", user.id).single();
  if (profile && !profile.onboarded) redirect("/onboarding");
  return <h1 className="text-[28px] font-medium tracking-[-0.03em]">Dashboard</h1>;
}
