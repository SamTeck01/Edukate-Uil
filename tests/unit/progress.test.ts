import { describe, expect, it } from "vitest";
import { materialPct, summarise } from "@/lib/study/progress";

const row = (material_id: string, course_id: string, status: string, last_page: number | null = null, page_count: number | null = 10) => ({ material_id, course_id, status, last_page, page_count });

describe("progress", () => {
  it("material % is 100 when completed, else pages read, capped below 100", () => {
    expect(materialPct({ status: "completed", last_page: 1, page_count: 10 })).toBe(100);
    expect(materialPct({ status: "in_progress", last_page: 5, page_count: 10 })).toBe(50);
    expect(materialPct({ status: "in_progress", last_page: 10, page_count: 10 })).toBe(99);
    expect(materialPct({ status: "opened", last_page: null, page_count: 10 })).toBe(0);
  });
  it("course and overall % share one definition", () => {
    const s = summarise(["a", "b"], new Map([["a", 4], ["b", 1]]), [row("1", "a", "completed"), row("2", "a", "in_progress", 3), row("3", "b", "completed")]);
    expect(s.perCourse.get("a")).toEqual({ done: 1, total: 4, studied: 2, pct: 25 });
    expect(s.perCourse.get("b")?.pct).toBe(100);
    expect(s.overall).toEqual({ done: 2, total: 5, pct: 40, basis: "courses" });
  });
  it("without courses, overall is completed ÷ started", () => {
    const s = summarise([], new Map(), [row("1", "x", "completed"), row("2", "x", "opened")]);
    expect(s.overall).toMatchObject({ done: 1, total: 2, pct: 50, basis: "started" });
  });
});
