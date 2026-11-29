import { ShieldKeyIcon } from "@hugeicons/core-free-icons";
import { StatusPage } from "./status-page";

/** S24 403. */
export function AccessDenied() {
  return (
    <StatusPage icon={ShieldKeyIcon} code="403" title="You don’t have access"
      message="This page is for staff only. If you think this is a mistake, send us feedback."
      primary={{ label: "Go home", href: "/dashboard" }} secondary={{ label: "Send feedback", href: "/feedback" }} />
  );
}
