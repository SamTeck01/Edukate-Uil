/** Route prefixes inside the (student) group — require a signed-in user. */
export const PROTECTED_PREFIXES = [
  "/onboarding", "/dashboard", "/library", "/courses", "/materials", "/upload",
  "/my-uploads", "/buhari", "/my-learning", "/quiz-history", "/profile",
  "/notifications", "/community", "/feedback", "/settings", "/admin",
] as const;

/** Auth pages a signed-in user should be bounced away from. */
export const GUEST_ONLY = ["/login", "/register"] as const;

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

export const isProtected = (path: string) => PROTECTED_PREFIXES.some((p) => matches(path, p));
export const isGuestOnly = (path: string) => GUEST_ONLY.some((p) => matches(path, p));

/** Only allow same-site relative paths for ?next= (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

export type RouteDecision = { redirect: string } | null;

export function decideRoute(pathname: string, search: string, signedIn: boolean, nextParam: string | null): RouteDecision {
  if (!signedIn && isProtected(pathname)) {
    return { redirect: `/login?next=${encodeURIComponent(pathname + search)}` };
  }
  // Signed-in students skip the marketing page and land on their dashboard.
  if (signedIn && pathname === "/") return { redirect: "/dashboard" };
  if (signedIn && isGuestOnly(pathname)) {
    return { redirect: safeNext(nextParam) };
  }
  return null;
}
