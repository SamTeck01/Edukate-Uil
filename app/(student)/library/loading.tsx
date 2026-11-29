import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading the library</span>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="mt-4 h-14 rounded-full" />
      <Skeleton className="mt-3 h-9 w-3/4 rounded-full" />
      {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="mt-3 h-[92px] rounded-[22px]" />)}
    </div>
  );
}
