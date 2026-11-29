/** Pure orphan selection for the upload cleanup cron. */
export type R2Object = { key: string; lastModified: Date };
export const ORPHAN_MIN_AGE_MS = 24 * 60 * 60 * 1000;

/** Objects under uploads/ older than 24h that no materials row references. */
export function selectOrphans(objects: R2Object[], referenced: Set<string>, now = new Date()): string[] {
  return objects
    .filter((o) => o.key.startsWith("uploads/") && now.getTime() - o.lastModified.getTime() > ORPHAN_MIN_AGE_MS && !referenced.has(o.key))
    .map((o) => o.key);
}
