import Image from "next/image";
import { cn } from "@/lib/utils";

export function Avatar({ name, url, size = 72, className }: { name: string; url?: string | null; size?: number; className?: string }) {
  const initial = name.trim()[0]?.toUpperCase() ?? "?";
  return url ? (
    <Image src={url} alt="" width={size} height={size} unoptimized className={cn("rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className={cn("flex items-center justify-center rounded-full bg-[#D6E6CC] font-semibold text-[#2F5A20]", className)} style={{ width: size, height: size, fontSize: size * 0.39 }}>{initial}</span>
  );
}
