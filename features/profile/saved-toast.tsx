"use client";
import { useEffect } from "react";
import { toast } from "sonner";

const MESSAGES: Record<string, string> = { profile: "Profile updated", courses: "Courses updated", password: "Password changed" };

/** Shows the success confirmation once, then drops ?saved= from the URL without a navigation. */
export function SavedToast({ saved }: { saved?: string }) {
  useEffect(() => {
    if (!saved || !MESSAGES[saved]) return;
    toast.success(MESSAGES[saved]);
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
  }, [saved]);
  return null;
}
