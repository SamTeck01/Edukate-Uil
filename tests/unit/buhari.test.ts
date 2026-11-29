import { describe, expect, it } from "vitest";
import { REFUSAL, buildAskMessages, buildSummaryMessages, dailyState, isRefusal, parseCitations, parseSummary, pickSummaryChunks } from "@/lib/ai/buhari";

const chunks = [{ page: 2, content: "Force equals mass times acceleration." }];
describe("buhari helpers", () => {
  it("builds a grounded ask prompt with only this material", () => {
    const m = buildAskMessages({ title: "Mech", mode: "explain", chunks, history: [], question: "What is F?" });
    expect(m[0].content).toContain(REFUSAL);
    expect(m[0].content).toContain("[Page 2]");
    expect(m[0].content).toContain("MATERIAL: Mech");
    expect(m.at(-1)).toEqual({ role: "user", content: "What is F?" });
  });
  it("guide mode withholds the answer until Show answer", () => {
    expect(buildAskMessages({ title: "t", mode: "guide", chunks, history: [], question: "q" })[0].content).toContain("Do NOT state the final answer");
    expect(buildAskMessages({ title: "t", mode: "guide", chunks, history: [], question: "q", showAnswer: true })[0].content).toContain("Show answer");
  });
  it("parses citations and filters to valid pages", () => {
    expect(parseCitations("A (p. 4) and p. 15–16, also (pp. 3, 9)")).toEqual([3, 4, 9, 15, 16]);
    expect(parseCitations("(p. 4) (p. 99)", [4])).toEqual([4]);
  });
  it("detects refusal", () => { expect(isRefusal(REFUSAL)).toBe(true); expect(isRefusal("Sure")).toBe(false); });
  it("daily limit", () => { expect(dailyState(49).blocked).toBe(false); expect(dailyState(50).blocked).toBe(true); expect(dailyState(60).left).toBe(0); });
  it("parses a stored summary", () => {
    const p = parseSummary("## In short\nHello.\n## Key points\n- Rate is second order (p. 15)\n- Inversion (p. 16–17).\n## Terms to know\n- **SN2** - one step");
    expect(p.short).toBe("Hello.");
    expect(p.points[0]).toEqual({ text: "Rate is second order", pages: [15] });
    expect(p.points[1].pages).toEqual([16, 17]);
    expect(p.terms).toHaveLength(1);
  });
  it("summary prompt and chunk picking stay within budget", () => {
    const big = Array.from({ length: 100 }, (_, i) => ({ page: i + 1, content: "x".repeat(1500) }));
    const picked = pickSummaryChunks(big);
    expect(picked.reduce((n, c) => n + c.content.length, 0)).toBeLessThan(17000);
    expect(buildSummaryMessages("T", "simple", picked)[0].content).toContain("simple");
  });
});
