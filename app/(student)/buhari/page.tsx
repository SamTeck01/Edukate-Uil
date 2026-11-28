import { SparklesIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T3.1 (S12).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Ask Buhari</h1>
      <EmptyState icon={SparklesIcon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
