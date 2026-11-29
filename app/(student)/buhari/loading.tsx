import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading Buhari</span>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-5 w-full max-w-md" />
      <Skeleton className="mt-6 h-14 rounded-full" />
      <Skeleton className="mt-6 h-[140px] rounded-[22px]" />
    </div>
  );
}
