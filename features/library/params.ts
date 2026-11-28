import { z } from "zod";
import { Constants } from "@/lib/supabase/types";

export const PAGE_SIZE = 20;
export const MAX_SHOWN = 100; // "Load more" stops here; refine search instead

const opt = <T extends z.ZodTypeAny>(s: T) => s.optional().catch(undefined);

/** Library state lives in the URL so Back restores search + filters. Invalid values are dropped, never thrown. */
export const librarySchema = z.object({
  q: opt(z.string().trim().max(100)),
  dept: opt(z.string().uuid()),
  level: opt(z.coerce.number().refine((n) => [100, 200, 300, 400, 500].includes(n))),
  sem: opt(z.enum(Constants.public.Enums.semester_t)),
  course: opt(z.string().uuid()),
  type: opt(z.enum(Constants.public.Enums.material_type)),
  session: opt(z.string().regex(/^\d{4}\/\d{4}$/)),
  sort: z.enum(["newest", "useful"]).catch("newest"),
  n: z.coerce.number().int().min(PAGE_SIZE).max(MAX_SHOWN).catch(PAGE_SIZE),
});
export type LibraryParams = z.infer<typeof librarySchema>;

export const FILTER_KEYS = ["dept", "level", "sem", "course", "type", "session"] as const;

export function toSearch(p: Partial<Record<keyof LibraryParams, string | number | undefined>>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === "" || (k === "sort" && v === "newest") || (k === "n" && Number(v) === PAGE_SIZE)) continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
