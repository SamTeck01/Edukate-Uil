import { describe, expect, it } from "vitest";
import { daysUntil, examDateToIso, fmt, goalPct, isDone, nextExam, pause, remainingMs, resume, start, weekStartLagos } from "@/lib/study/focus";

describe("exam countdown (Lagos)", () => {
  it("counts calendar days in Lagos time", () => {
    const now = new Date("2026-03-01T22:30:00Z"); // 23:30 Lagos on 1 Mar
    expect(daysUntil(examDateToIso("2026-03-01"), now)).toBe(0);
    expect(daysUntil(examDateToIso("2026-03-13"), now)).toBe(12);
    expect(daysUntil("2026-03-01T23:30:00Z", now)).toBe(1); // 00:30 Lagos on 2 Mar
  });
  it("picks the nearest upcoming and ignores past", () => {
    const now = new Date("2026-03-01T08:00:00Z");
    const n = nextExam([{ exam_at: examDateToIso("2026-02-20") }, { exam_at: examDateToIso("2026-04-01") }, { exam_at: examDateToIso("2026-03-05") }], now);
    expect(n?.days).toBe(4);
    expect(nextExam([{ exam_at: examDateToIso("2026-02-20") }], now)).toBeNull();
  });
});

describe("weekly goal", () => {
  it("caps percent and handles zero", () => {
    expect(goalPct(5, 8)).toBe(63);
    expect(goalPct(9, 8)).toBe(100);
    expect(goalPct(1, 0)).toBe(0);
  });
  it("week starts Monday 00:00 Lagos", () => {
    expect(weekStartLagos(new Date("2026-03-04T12:00:00Z")).toISOString()).toBe("2026-03-01T23:00:00.000Z");
  });
});

describe("focus timer state", () => {
  it("runs on wall-clock, pauses and resumes", () => {
    let s = start(0, 25, null);
    expect(remainingMs(s, 60_000)).toBe(24 * 60_000);
    s = pause(s, 60_000);
    expect(remainingMs(s, 600_000)).toBe(24 * 60_000);
    s = resume(s, 600_000);
    expect(remainingMs(s, 660_000)).toBe(23 * 60_000);
    expect(isDone(s, 600_000 + 24 * 60_000)).toBe(true);
  });
  it("formats mm:ss", () => { expect(fmt(25 * 60_000)).toBe("25:00"); expect(fmt(61_000)).toBe("01:01"); });
});
