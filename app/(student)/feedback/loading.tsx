import { Skeleton, SkeletonList } from "@/components/ui/skeleton";

export default function Loading() {
  return <div><Skeleton className="h-11 w-48" /><div className="mt-6"><SkeletonList rows={4} label="Loading feedback form" /></div></div>;
}
