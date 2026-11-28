import { Settings02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T5.4 (S23).
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Settings</h1>
      <EmptyState icon={Settings02Icon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Profile", href: "/profile" }} />
    </>
  );
}
