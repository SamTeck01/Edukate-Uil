import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("keeps its label in place while loading (no width jump) and announces the busy state", () => {
    render(<Button loading loadingLabel="Saving">Continue</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toHaveProperty("disabled", true);
    expect(btn.getAttribute("aria-busy")).toBe("true");
    expect(btn.textContent).toContain("Continue"); // still laid out, just invisible
    expect(btn.querySelector(".opacity-0")?.textContent).toBe("Continue");
    expect(btn.textContent).toContain("Saving");
    expect(btn.querySelectorAll(".dots > span")).toHaveLength(3);
  });
  it("is a normal button when idle", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveProperty("disabled", false);
  });
});
