const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "2 hours ago", "yesterday", … */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return "just now";
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(s / 86400), "day");
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Time-of-day word in Nigeria (WAT), where students are. */
export function partOfDay(now = new Date()): "morning" | "afternoon" | "evening" | "tonight" {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(now));
  if (h < 5) return "tonight";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  if (h < 21) return "evening";
  return "tonight";
}

export const firstName = (full: string) => full.trim().split(/\s+/)[0] || "there";

/** URL segment for a course code: "CHM 101" → "CHM101". */
export const courseSlug = (code: string) => code.replace(/\s+/g, "").toUpperCase();
