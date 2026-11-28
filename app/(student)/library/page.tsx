import { LibraryIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T2.1 (S07).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Library</h1>
      <EmptyState icon={LibraryIcon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
