import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading your dashboard</span>
      <Skeleton className="h-[76px] w-56" />
      <Skeleton className="mt-3 h-4 w-40" />
      <Skeleton className="mt-[18px] h-12 rounded-full" />
      <Skeleton className="mt-[22px] h-[190px] rounded-[24px]" />
      <div className="mt-[22px] flex gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[150px] w-[142px] shrink-0 rounded-[22px]" />)}</div>
    </div>
  );
}
