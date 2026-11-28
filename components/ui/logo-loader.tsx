import { cn } from "@/lib/utils";

/** Progress-E logo loader: the three bars fill one by one, then pulse (docs/MOTION.md). */
export function LogoLoader({ size = 48, label = "Loading", className }: { size?: number; label?: string; className?: string }) {
  return (
    <span role="status" className={cn("inline-flex", className)}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="logo-loader">
        <rect x="16" y="16" width="68" height="18" rx="9" fill="var(--ink)" />
        <rect x="16" y="41" width="46" height="18" rx="9" fill="var(--lime-deep)" />
        <rect x="16" y="66" width="68" height="18" rx="9" fill="var(--ink)" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
