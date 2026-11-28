import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading your profile</span>
      <Skeleton className="h-10 w-36" />
      <Skeleton className="mt-4 h-[108px] rounded-[26px]" />
      <Skeleton className="mt-2.5 h-[76px] rounded-[22px]" />
      <Skeleton className="mt-[52px] h-[250px] rounded-[22px]" />
    </div>
  );
}
