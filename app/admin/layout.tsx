import { redirect } from "next/navigation";
import { AccessDenied } from "@/features/errors/access-denied";
import { AdminSidebar } from "@/features/admin/sidebar";
import { getStaff } from "@/lib/supabase/staff";

export const metadata = { title: "Admin · edukate" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getStaff();
  if (!user) redirect("/login?next=/admin");
  if (!profile) {
    // S24 403: students never get admin markup or data.
    return <AccessDenied />;
  }
  const { count } = await supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <div className="flex min-h-dvh flex-col bg-mist md:flex-row">
      <AdminSidebar name={profile.full_name} role={profile.role} pending={count ?? 0} />
      <main className="min-w-0 flex-1 p-5 md:p-8">{children}</main>
    </div>
  );
}
