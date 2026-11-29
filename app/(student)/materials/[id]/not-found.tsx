import { LibraryIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

export default function MaterialNotFound() {
  return <EmptyState icon={LibraryIcon} title="Material not available" description="It may have been removed, or it isn’t approved yet." action={{ label: "Go to the library", href: "/library" }} />;
}
