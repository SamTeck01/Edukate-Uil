import { describe, expect, it } from "vitest";
import { activeSection } from "@/features/shell/nav-items";

describe("activeSection", () => {
  it.each([
    ["/dashboard", "/dashboard"], ["/library", "/library"], ["/courses/CHM101", "/library"],
    ["/materials/x", "/library"], ["/buhari/chat", "/buhari"], ["/quiz-history", "/my-learning"],
    ["/settings", "/profile"], ["/notifications", null],
  ])("%s → %s", (path, want) => expect(activeSection(path)).toBe(want));
});
