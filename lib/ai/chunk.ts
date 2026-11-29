/** Pure chunking helpers (no server-only so they can be unit-tested). */
export type PageText = { page: number; text: string };
export type Chunk = { page: number; chunkIndex: number; content: string; tokenEstimate: number };

export const estimateTokens = (s: string) => Math.ceil(s.length / 4);

/** ~targetTokens per chunk, never crossing a page; `overlapTokens` of trailing words repeated within a page. */
export function chunkPages(pages: PageText[], targetTokens = 800, overlapTokens = 80): Chunk[] {
  const out: Chunk[] = [];
  const maxChars = targetTokens * 4;
  const overlapWords = Math.max(0, Math.floor((overlapTokens * 4) / 6));
  for (const { page, text } of pages) {
    const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (!words.length) continue;
    let cur: string[] = [];
    let len = 0;
    let emitted = false;
    for (const raw of words) {
      const w = raw.length > maxChars ? raw.slice(0, maxChars) : raw;
      if (len + w.length + 1 > maxChars && cur.length) {
        const content = cur.join(" ");
        out.push({ page, chunkIndex: out.length, content, tokenEstimate: estimateTokens(content) });
        emitted = true;
        cur = cur.slice(Math.max(0, cur.length - overlapWords));
        len = cur.join(" ").length;
      }
      cur.push(w);
      len += w.length + 1;
    }
    const content = cur.join(" ");
    const prev = out[out.length - 1];
    // skip a tail that is only the overlap of the previous chunk
    if (content && !(emitted && prev.content.endsWith(content))) out.push({ page, chunkIndex: out.length, content, tokenEstimate: estimateTokens(content) });
  }
  return out;
}
