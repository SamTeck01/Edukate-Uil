"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { regenerateStudySet } from "./actions";

/** Staff only (rendered only for staff; the action re-checks on the server). */
export function RegenerateButton({ materialId, kind }: { materialId: string; kind: "flashcards" | "quiz" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button size="sm" variant="white" loading={busy} loadingLabel="Regenerating" className="mt-6" onClick={async () => {
      setBusy(true);
      const r = await regenerateStudySet(materialId, kind);
      setBusy(false);
      if (r.ok) { toast.success("Regenerated"); router.refresh(); } else toast.error(r.error);
    }}>Regenerate (staff)</Button>
  );
}
