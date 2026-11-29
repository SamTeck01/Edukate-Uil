import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div className="grid gap-3.5 lg:grid-cols-[260px_1fr_300px]"><Skeleton className="h-[480px] rounded-[24px]" /><Skeleton className="h-[480px] rounded-[24px]" /><Skeleton className="h-[480px] rounded-[24px]" /></div>;
}
