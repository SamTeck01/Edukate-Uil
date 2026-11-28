import { BookOpen02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T2.3 (S09).
export default function MaterialPage() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Material</h1>
      <EmptyState icon={BookOpen02Icon} title="Viewer coming soon" description="The material viewer arrives in the next release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
