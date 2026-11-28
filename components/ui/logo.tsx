import Image from "next/image";
import { cn } from "@/lib/utils";

/** "Progress E" mark + lowercase wordmark (CLAUDE.md). */
export function Logo({ size = 30, className, dark = false }: { size?: number; className?: string; dark?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <Image src={dark ? "/logo-mark-dark.svg" : "/logo-mark.svg"} alt="" width={size} height={size} priority />
      <span className="font-bold tracking-[-0.045em]" style={{ fontSize: size * 0.77 }}>edukate</span>
    </span>
  );
}
