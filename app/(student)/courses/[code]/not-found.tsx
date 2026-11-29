import { Book02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";

export default function CourseNotFound() {
  return <EmptyState icon={Book02Icon} title="Course not found" description="That course code doesn’t exist. Search the library to find the right one." action={{ label: "Go to the library", href: "/library" }} />;
}
