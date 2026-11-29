import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading My Learning</span>
      <Skeleton className="h-10 w-52" />
      <div className="mt-4 grid grid-cols-2 gap-2.5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[102px] rounded-[20px]" />)}</div>
      <Skeleton className="mt-6 h-[180px] rounded-[22px]" />
      <Skeleton className="mt-6 h-[100px] rounded-[20px]" />
    </div>
  );
}
