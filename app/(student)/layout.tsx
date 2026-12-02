import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstName } from "@/lib/format";
import { resolveAvatarUrl } from "@/lib/storage/avatar-url";
import { AppHeader } from "@/features/shell/app-header";
import { BottomNav } from "@/features/shell/bottom-nav";
import { Sidebar } from "@/features/shell/sidebar";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login"); // middleware normally catches this first
  const { data: profile } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle();

  const { count: unread } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null);

  return (
    <div className="relative flex min-h-dvh overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(136,239,68,0.28),rgba(136,239,68,0)_65%)]" />
      <Sidebar />
      <div className="app-main relative mx-auto w-full min-w-0 max-w-3xl px-[18px] pb-[130px] pt-6 lg:pb-12 lg:pt-8">
        <AppHeader firstName={firstName(profile?.full_name ?? "")} avatarUrl={await resolveAvatarUrl(profile?.avatar_url)} unread={unread ?? 0} />
        <div className="mt-6">{children}</div>
      </div>
      <BottomNav />
    </div>
  );
}
