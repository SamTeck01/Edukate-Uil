"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { ADMIN_MODULES } from "./modules";

export function AdminSidebar({ name, role, pending }: { name: string; role: string; pending: number }) {
  const path = usePathname();
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return (
    <aside className="flex shrink-0 flex-col gap-1 border-b border-[#E2E8EB] bg-white p-4 md:sticky md:top-0 md:h-dvh md:w-60 md:border-b-0 md:border-r md:pt-6">
      <div className="flex items-center gap-2 px-2 pb-3 md:pb-5">
        <span className="text-[21px] font-bold tracking-[-0.045em]">edukate</span>
        <span className="ml-auto rounded-full bg-mist px-2 py-0.5 text-[11px] font-bold text-text-3">Admin</span>
      </div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {ADMIN_MODULES.map((m) => {
          const on = m.href === "/admin" ? path === "/admin" : path === m.href || path.startsWith(m.href + "/");
          return (
            <Link key={m.id} href={m.href} aria-current={on ? "page" : undefined}
              className={cn("flex h-11 shrink-0 items-center gap-3 rounded-[14px] px-3 text-[15px]", on ? "bg-ink font-semibold text-white" : "font-medium text-text-3 hover:bg-mist")}>
              <Icon icon={m.icon} size={18} /><span>{m.label}</span>
              {m.slug === "review" && pending > 0 && <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-lime px-1.5 text-xs font-bold text-ink">{pending}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden items-center gap-2.5 rounded-2xl bg-[#F4F7F8] p-3 md:flex">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#D6E6CC] text-sm font-bold text-[#2F5A20]">{initials}</span>
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{name}</p><p className="text-xs capitalize text-grey-text">{role}</p></div>
      </div>
      <Link href="/dashboard" className="mt-2 hidden px-3 text-xs font-semibold text-text-2 underline md:block">Back to student app</Link>
    </aside>
  );
}
