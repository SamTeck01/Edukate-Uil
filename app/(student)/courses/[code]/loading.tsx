import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading course</span>
      <Skeleton className="size-11 rounded-full" />
      <Skeleton className="mt-4 h-[190px] rounded-[26px]" />
      <Skeleton className="mt-4 h-12 rounded-full" />
      <Skeleton className="mt-5 h-[200px] rounded-[22px]" />
    </div>
  );
}
