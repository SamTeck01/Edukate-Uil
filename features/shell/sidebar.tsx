"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeSection } from "./nav-items";

/** Desktop (≥1024px) sidebar built from the same nav items and active style. */
export function Sidebar() {
  const pathname = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [pathname]);
  const active = pending ?? activeSection(pathname);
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
                  onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) setPending(item.href); }}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-12 items-center gap-3 rounded-full pl-1.5 pr-4 font-semibold",
                    isActive ? "text-white" : "text-ink hover:bg-white/70",
                  )}
                >
                  {isActive && <motion.span layoutId="side-pill" transition={{ duration: 0.3, ease: [0.65, 0, 0.35, 1] }} className="absolute inset-0 rounded-full bg-ink" />}
                  <span className={cn("relative flex size-9 items-center justify-center rounded-full",
                    isActive ? "bg-white text-ink" : "buhari" in item ? "bg-lime" : "bg-white")}>
                    <Icon icon={item.icon} size={18} />
                  </span>
                  <span className="relative">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
