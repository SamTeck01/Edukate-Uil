"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

/** Update some library params in the URL (resetting "load more" unless told otherwise). */
export function useLibraryUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // Pending = we asked for a URL the router hasn't shown yet (cleared when params change).
  const [pending, setPending] = useState(false);
  useEffect(() => setPending(false), [params]);
  const update = useCallback((patch: Record<string, string | undefined>, opts: { keepPage?: boolean; push?: boolean } = {}) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) sp.set(k, v); else sp.delete(k); }
    if (!opts.keepPage) sp.delete("n");
    if (sp.get("sort") === "newest") sp.delete("sort");
    const url = `${pathname}${sp.toString() ? `?${sp}` : ""}`;
    setPending(true);
    if (opts.push) router.push(url, { scroll: false }); else router.replace(url, { scroll: false });
  }, [params, pathname, router]);
  return { update, pending, params };
}
