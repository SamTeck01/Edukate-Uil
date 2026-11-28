import { Notification01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T5.1 (S20).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Notifications</h1>
      <EmptyState icon={Notification01Icon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
