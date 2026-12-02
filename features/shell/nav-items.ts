import { Analytics01Icon, Home01Icon, LibraryIcon, SparklesIcon, UserIcon } from "@hugeicons/core-free-icons";

/** Order matches the approved bottom nav (artboard "06 Dashboard"). */
export const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home01Icon },
  { href: "/library", label: "Library", icon: LibraryIcon },
  { href: "/buhari", label: "Ask Buhari", short: "Buhari", icon: SparklesIcon, buhari: true },
  { href: "/my-learning", label: "My Learning", short: "Learning", icon: Analytics01Icon },
  { href: "/profile", label: "Profile", icon: UserIcon },
] as const;

/** Which nav section owns a path (courses/materials live under Library). */
export function activeSection(pathname: string): string | null {
  if (/^\/(courses|materials|upload|my-uploads)(\/|$)/.test(pathname)) return "/library";
  if (/^\/quiz-history(\/|$)/.test(pathname)) return "/my-learning";
  if (/^\/(settings|feedback)(\/|$)/.test(pathname)) return "/profile";
  const hit = NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
  return hit?.href ?? null;
}
