import { UserIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T1.7 (S19).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Profile</h1>
      <EmptyState icon={UserIcon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
