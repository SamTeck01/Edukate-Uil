"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeSection } from "./nav-items";

/** Desktop (≥1024px) sidebar built from the same nav items and active style. */
export function Sidebar() {
  const active = activeSection(usePathname());
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 p-5 lg:flex">
      <Link href="/dashboard" className="flex items-center gap-2 px-2 pt-2">
        <Image src="/logo-mark.svg" alt="" width={30} height={30} />
        <span className="text-xl font-bold tracking-[-0.045em]">edukate</span>
      </Link>
      <nav aria-label="Main">
        <ul className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === active;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-3 rounded-full pl-1.5 pr-4 font-semibold",
                    isActive ? "bg-ink text-white" : "text-ink hover:bg-white/70",
                  )}
                >
                  <span className={cn("flex size-9 items-center justify-center rounded-full",
                    isActive ? "bg-white text-ink" : "buhari" in item ? "bg-lime" : "bg-white")}>
                    <Icon icon={item.icon} size={18} />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
