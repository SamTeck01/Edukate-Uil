import { AppHeader } from "@/features/shell/app-header";
import { BottomNav } from "@/features/shell/bottom-nav";
import { Sidebar } from "@/features/shell/sidebar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(136,239,68,0.28),rgba(136,239,68,0)_65%)]" />
      <Sidebar />
      <div className="relative mx-auto w-full min-w-0 max-w-3xl px-[18px] pb-[130px] pt-6 lg:pb-12 lg:pt-8">
        <AppHeader />
        <div className="mt-6">{children}</div>
      </div>
      <BottomNav />
    </div>
  );
}
