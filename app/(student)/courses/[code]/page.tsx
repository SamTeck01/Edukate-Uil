import { Book02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T2.2 (S08).
export default async function CoursePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">{decodeURIComponent(code)}</h1>
      <EmptyState icon={Book02Icon} title="Course page coming soon" description="Course materials will be listed here in the next release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
