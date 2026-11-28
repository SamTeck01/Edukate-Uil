import { Upload04Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Placeholder until T2.4 (S10).
export default function UploadPage() {
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Upload</h1>
      <EmptyState icon={Upload04Icon} title="Uploads open soon" description="Sharing materials arrives in the next release." action={{ label: "Back to Library", href: "/library" }} />
    </>
  );
}
