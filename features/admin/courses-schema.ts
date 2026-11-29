import { z } from "zod";

export const normCode = (c: string) => c.replace(/\s+/g, "").toUpperCase();
/** "chm101" / "CHM  101" -> "CHM 101" */
export const prettyCode = (c: string) => { const n = normCode(c); const m = n.match(/^([A-Z]+)(\d.*)$/); return m ? `${m[1]} ${m[2]}` : n; };

export const courseSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().trim().min(3, "Enter the course code, e.g. CHM 101").max(20).regex(/^[A-Za-z]{2,5}\s*\d{3}[A-Za-z]?$/, "Use a code like CHM 101"),
  title: z.string().trim().min(3, "Enter a title of at least 3 characters").max(140),
  departmentId: z.string().uuid("Choose a department"),
  level: z.coerce.number().int().refine((n) => [100, 200, 300, 400, 500].includes(n), "Level must be 100–500"),
  semester: z.enum(["first", "second"], { message: "Choose a semester" }),
});
export const departmentSchema = z.object({ id: z.string().uuid().optional(), name: z.string().trim().min(2, "Enter a department name").max(80) });

/** Minimal RFC-4180 CSV parser (quotes, commas, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && src[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((c) => c.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

export const IMPORT_COLUMNS = ["code", "title", "department", "level", "semester"] as const;
export type ImportRow = { line: number; code: string; title: string; department: string; level: string; semester: string };
export function toImportRows(text: string): { rows: ImportRow[]; error?: string } {
  const all = parseCsv(text);
  if (!all.length) return { rows: [], error: "The file is empty." };
  const head = all[0].map((h) => h.trim().toLowerCase());
  const idx = IMPORT_COLUMNS.map((c) => head.indexOf(c));
  const missing = IMPORT_COLUMNS.filter((_, i) => idx[i] < 0);
  if (missing.length) return { rows: [], error: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Expected header: ${IMPORT_COLUMNS.join(",")}` };
  const rows = all.slice(1).map((r, i) => {
    const g = (k: number) => (r[idx[k]] ?? "").trim();
    return { line: i + 2, code: g(0), title: g(1), department: g(2), level: g(3), semester: g(4) };
  });
  if (!rows.length) return { rows: [], error: "No course rows found under the header." };
  if (rows.length > 500) return { rows: [], error: "Import up to 500 rows at a time." };
  return { rows };
}
export const parseSemester = (s: string): "first" | "second" | null => {
  const v = s.trim().toLowerCase();
  return /^(1|1st|first)( semester)?$/.test(v) ? "first" : /^(2|2nd|second)( semester)?$/.test(v) ? "second" : null;
};
