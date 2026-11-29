import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldKeyIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { AdminSidebar } from "@/features/admin/sidebar";
import { getStaff } from "@/lib/supabase/staff";

export const metadata = { title: "Admin · edukate" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getStaff();
  if (!user) redirect("/login?next=/admin");
  if (!profile) {
    // S24 403: students never get admin markup or data.
    return (
      <main className="flex min-h-dvh items-center justify-center bg-mist px-[18px]">
        <div role="alert" className="flex max-w-sm flex-col items-center rounded-[24px] bg-white px-6 py-10 text-center shadow-card">
          <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger"><Icon icon={ShieldKeyIcon} size={26} /></span>
          <p className="mt-4 text-sm font-semibold text-grey-text">403</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">Access denied</h1>
          <p className="mt-2 text-sm text-text-2">You don’t have permission to open this page. If you think this is a mistake, ask an administrator.</p>
          <Link href="/dashboard" className="mt-6 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">Back to dashboard</Link>
        </div>
      </main>
    );
  }
  const { count } = await supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <div className="flex min-h-dvh flex-col bg-mist md:flex-row">
      <AdminSidebar name={profile.full_name} role={profile.role} pending={count ?? 0} />
      <main className="min-w-0 flex-1 p-5 md:p-8">{children}</main>
    </div>
  );
}
