import { CloudUploadIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T2.5 (S11).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">My uploads</h1>
      <EmptyState icon={CloudUploadIcon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Profile", href: "/profile" }} />
    </>
  );
}
