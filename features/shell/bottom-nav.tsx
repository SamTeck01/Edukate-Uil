"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeSection } from "./nav-items";

/** Floating pill nav (mobile/tablet). Active item = dark pill WITH its label, so it's not colour-only. */
export function BottomNav() {
  const active = activeSection(usePathname());
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:hidden">
      <ul className="flex max-w-full items-center gap-1.5 rounded-full border border-white bg-white/80 p-1.5 shadow-[0_16px_36px_-16px_rgba(29,33,26,0.35)] backdrop-blur-md">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === active;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={isActive ? undefined : item.label}
                className={cn(
                  "flex h-12 items-center rounded-full",
                  isActive ? "gap-2 bg-ink pl-1.5 pr-4 text-sm font-semibold text-white" : "w-12 justify-center",
                  !isActive && ("buhari" in item ? "bg-lime" : "bg-white"),
                )}
              >
                <span className={cn("flex items-center justify-center rounded-full", isActive && "size-9 bg-white text-ink")}>
                  <Icon icon={item.icon} size={isActive ? 18 : 20} />
                </span>
                {isActive && <span className="whitespace-nowrap">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
