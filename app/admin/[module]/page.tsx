import { notFound } from "next/navigation";
import { Clock01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ADMIN_MODULES } from "@/features/admin/modules";

export default async function ComingSoon({ params }: { params: Promise<{ module: string }> }) {
  const slug = (await params).module;
  const m = ADMIN_MODULES.find((x) => x.slug === slug && x.slug !== "" && !x.built);
  if (!m) notFound();
  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">{m.label}</h1>
      <p className="mb-6 text-text-2">{m.id}</p>
      <div className="max-w-xl"><EmptyState icon={Clock01Icon} title="Coming soon" description={`${m.blurb} This module isn’t built yet.`} action={{ label: "Open the review queue", href: "/admin/review" }} /></div>
    </>
  );
}
