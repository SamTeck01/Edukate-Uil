import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading material</span>
      <div className="flex items-center gap-2.5"><Skeleton className="size-11 rounded-full" /><Skeleton className="h-10 flex-1" /></div>
      <Skeleton className="mt-6 h-[440px] rounded-[22px]" />
      <Skeleton className="mt-4 h-[68px] rounded-[22px]" />
    </div>
  );
}
