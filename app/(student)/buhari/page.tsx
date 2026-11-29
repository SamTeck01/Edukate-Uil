import { redirect } from "next/navigation";
import { z } from "zod";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

// Home placeholder until T3.1 (S12). /buhari?material=…&mode=… forwards to the material's Buhari screen.
export default async function Page({ searchParams }: { searchParams: Promise<{ material?: string; mode?: string }> }) {
  const sp = await searchParams;
  const id = z.string().uuid().safeParse(sp.material);
  if (id.success) {
    if (sp.mode === "summary" || sp.mode === "ask") redirect(`/buhari/materials/${id.data}?tab=${sp.mode}`);
    if (sp.mode === "flashcards") redirect(`/flashcards/${id.data}`);
    if (sp.mode === "quiz") redirect(`/quiz/${id.data}`);
    redirect(`/materials/${id.data}`);
  }
  return (
    <>
      <h1 className="mb-4 text-[28px] font-medium tracking-[-0.03em]">Ask Buhari</h1>
      <EmptyState icon={SparklesIcon} title="Not built yet" description="This section arrives in a later release." action={{ label: "Back to Home", href: "/dashboard" }} />
    </>
  );
}
