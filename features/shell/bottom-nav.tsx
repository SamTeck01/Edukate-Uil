"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeSection } from "./nav-items";

const SLIDE = { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const };

/**
 * Floating pill nav (mobile/tablet). The active dark pill slides to the tapped tab (layoutId "nav-pill"),
 * and the active item shows its label — so the current section isn't shown by colour alone.
 */
export function BottomNav() {
  const pathname = usePathname();
  // Move the pill the instant a tab is tapped instead of waiting for the next page to render.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [pathname]);
  const active = pending ?? activeSection(pathname);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:hidden">
      <ul className="flex max-w-full items-center gap-1 rounded-full min-[380px]:gap-1.5 border border-white bg-white/80 p-1.5 shadow-[0_16px_36px_-16px_rgba(29,33,26,0.35)] backdrop-blur-md">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === active;
          return (
            <motion.li key={item.href} layout transition={SLIDE}>
              <Link
                href={item.href}
                onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) setPending(item.href); }}
                aria-current={isActive ? "page" : undefined}
                aria-label={isActive ? undefined : item.label}
                className={cn("relative flex h-12 items-center rounded-full", isActive ? "gap-2 pl-1.5 pr-4 text-sm font-semibold text-white" : "w-12 justify-center", !isActive && ("buhari" in item ? "bg-lime" : "bg-white"))}
              >
                {isActive && <motion.span layoutId="nav-pill" transition={SLIDE} className="absolute inset-0 rounded-full bg-ink" />}
                <motion.span
                  key={isActive ? "on" : "off"}
                  initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ duration: 0.1 }}
                  className={cn("relative flex items-center justify-center rounded-full", isActive && "size-9 bg-white text-ink")}
                >
                  <Icon icon={item.icon} size={isActive ? 18 : 20} />
                </motion.span>
                {isActive && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08, duration: 0.18 }} className="relative whitespace-nowrap">
                    <span data-short={"short" in item ? item.short : undefined} className="nav-label">{item.label}</span>
                  </motion.span>
                )}
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </nav>
  );
}
