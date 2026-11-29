import { SkeletonList, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div><Skeleton className="h-11 w-full rounded-full" /><Skeleton className="mt-4 h-10 w-48" /><div className="mt-6"><SkeletonList rows={4} label="Loading your uploads" /></div></div>;
}
