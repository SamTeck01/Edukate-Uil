"use client";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { StatusPage } from "@/features/errors/status-page";

/** S24 500 for any route outside the student shell. Technical details are never shown. */
export default function RootError({ reset }: { error: Error; reset: () => void }) {
  return (
    <StatusPage icon={Alert02Icon} title="Something went wrong" message="We couldn’t complete that. Check your connection and try again."
      primary={{ label: "Try again", onClick: reset }} secondary={{ label: "Go home", href: "/" }} />
  );
}
