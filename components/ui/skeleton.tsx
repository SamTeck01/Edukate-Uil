import { cn } from "@/lib/utils";

/** Loading placeholder. Screen readers get one "Loading" announcement from the container (see SkeletonList). */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-2xl bg-white/70", className)} {...props} />;
}

export function SkeletonList({ rows = 3, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2.5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-[68px] rounded-[20px]" />
      ))}
    </div>
  );
}
