import Link from "next/link";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

/** S24 404 inside the student shell (nav stays visible). */
export default function StudentNotFound() {
  return (
    <>
      <EmptyState icon={Search01Icon} title="We can’t find that page" description="The link may be old, or the material was removed."
        action={{ label: "Go home", href: "/dashboard" }} />
      <p className="mt-4 text-center text-sm"><Link href="/library" className="font-semibold underline">Search library</Link></p>
    </>
  );
}
