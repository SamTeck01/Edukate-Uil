import { describe, expect, it } from "vitest";
import { chunkPages } from "@/lib/ai/chunk";

const words = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");

describe("chunkPages", () => {
  it("keeps each page's text in its own page-tagged chunk", () => {
    const c = chunkPages([{ page: 1, text: "alpha beta" }, { page: 2, text: "gamma delta" }]);
    expect(c.map((x) => [x.page, x.content])).toEqual([[1, "alpha beta"], [2, "gamma delta"]]);
    expect(c.map((x) => x.chunkIndex)).toEqual([0, 1]);
  });
  it("splits long pages within size limits and never crosses pages", () => {
    const c = chunkPages([{ page: 1, text: words(2000, "a") }, { page: 2, text: words(50, "b") }], 200, 20);
    expect(c.length).toBeGreaterThan(3);
    for (const x of c) {
      expect(x.content.length).toBeLessThanOrEqual(200 * 4);
      expect(x.page === 1 ? !x.content.includes("b0") : !x.content.includes("a0 ")).toBe(true);
    }
    expect(c.filter((x) => x.page === 2)).toHaveLength(1);
  });
  it("skips empty pages and overlaps consecutive chunks", () => {
    const c = chunkPages([{ page: 1, text: "   " }, { page: 2, text: words(600, "w") }], 100, 20);
    expect(c.every((x) => x.page === 2)).toBe(true);
    const [a, b] = c;
    expect(b.content.startsWith(a.content.split(" ").slice(-13).join(" "))).toBe(true);
  });
});
