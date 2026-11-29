import { Search01Icon } from "@hugeicons/core-free-icons";
import { StatusPage } from "@/features/errors/status-page";

export const metadata = { title: "Page not found · edukate" };

/** S24 404 for signed-out visitors and unknown top-level URLs. */
export default function NotFound() {
  return (
    <StatusPage icon={Search01Icon} code="404" title="We can’t find that page"
      message="The link may be old, or the material was removed."
      primary={{ label: "Go home", href: "/" }} secondary={{ label: "Search library", href: "/library" }} />
  );
}
