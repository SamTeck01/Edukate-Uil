import { describe, expect, it } from "vitest";
import { NEW_CARD, schedule, intervalLabel } from "@/lib/study/sm2";
import { pickQuestions, scoreAnswers } from "@/lib/study/quiz";
import { extractJson, generate } from "@/lib/ai/study";

const now = new Date("2026-01-01T00:00:00Z");
const days = (d: Date) => Math.round((d.getTime() - now.getTime()) / 86_400_000);

describe("SM-2 scheduling", () => {
  it("good: 1 day, then 3, then interval*ease", () => {
    const a = schedule(NEW_CARD, "good", now);
    expect(days(a.dueAt)).toBe(1);
    const b = schedule(a, "good", now);
    expect(days(b.dueAt)).toBe(3);
    expect(schedule(b, "good", now).intervalDays).toBe(Math.round(3 * 2.5));
  });
  it("again resets to minutes and lowers ease (floor 1.3)", () => {
    const a = schedule({ ease: 1.35, intervalDays: 10, reps: 4 }, "again", now);
    expect(a.reps).toBe(0); expect(a.intervalDays).toBe(0); expect(a.ease).toBe(1.3);
    expect(a.dueAt.getTime() - now.getTime()).toBe(10 * 60_000);
  });
  it("easy > good > hard intervals; ease moves", () => {
    const s = { ease: 2.5, intervalDays: 6, reps: 3 };
    const [h, g, e] = (["hard", "good", "easy"] as const).map((r) => schedule(s, r, now));
    expect(h.intervalDays).toBeLessThan(g.intervalDays); expect(g.intervalDays).toBeLessThan(e.intervalDays);
    expect(h.ease).toBeLessThan(2.5); expect(e.ease).toBeGreaterThan(2.5);
  });
  it("labels", () => { expect(intervalLabel(NEW_CARD, "good")).toBe("1 day"); expect(intervalLabel(NEW_CARD, "again")).toBe("10 min"); });
});

describe("quiz scoring", () => {
  it("counts only correct, unanswered is wrong", () => {
    const r = scoreAnswers([{ questionId: "a", chosen: 1, correctIndex: 1 }, { questionId: "b", chosen: null, correctIndex: 0 }, { questionId: "c", chosen: 2, correctIndex: 3 }]);
    expect(r).toEqual({ correct: 1, total: 3, pct: 33 });
  });
  it("picks without duplicates", () => {
    const p = pickQuestions([1, 2, 3, 4, 5, 6], 4);
    expect(p).toHaveLength(4); expect(new Set(p).size).toBe(4);
  });
});

const chunks = [{ page: 1, content: "SN2 is bimolecular." }, { page: 3, content: "Tertiary carbocations are stable." }];
const q = (i: number) => ({ question: `Question number ${i}?`, options: ["a", "b", "c", "d"], correct_index: 1, explanation: "Because.", topic: "Mechanisms", page: 2 });

describe("generation validation (stubbed model)", () => {
  it("parses fenced JSON with a think block and snaps pages to real ones", async () => {
    const reply = "<think>hm</think>```json\n" + JSON.stringify(Array.from({ length: 6 }, (_, i) => q(i))) + "\n```";
    const out = await generate<{ page: number }>("quiz", chunks, async () => reply);
    expect(out).toHaveLength(6);
    expect([1, 3]).toContain(out[0].page);
  });
  it("retries once on invalid output then succeeds", async () => {
    let n = 0;
    const out = await generate("quiz", chunks, async () => (n++ === 0 ? "not json" : JSON.stringify(Array.from({ length: 5 }, (_, i) => q(i)))));
    expect(out).toHaveLength(5); expect(n).toBe(2);
  });
  it("rejects wrong option count / bad index after retries", async () => {
    const bad = JSON.stringify(Array.from({ length: 5 }, (_, i) => ({ ...q(i), options: ["a", "b"] })));
    await expect(generate("quiz", chunks, async () => bad)).rejects.toThrow(/Could not generate/);
    expect(() => extractJson("nothing")).toThrow();
  });
  it("flashcards need page + front/back", async () => {
    const cards = Array.from({ length: 5 }, (_, i) => ({ front: `Define term ${i}`, back: "A definition", page: 1 }));
    expect(await generate("flashcards", chunks, async () => JSON.stringify(cards))).toHaveLength(5);
  });
});
