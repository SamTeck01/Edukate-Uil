import { describe, expect, it } from "vitest";
import { firstName } from "@/lib/format";

describe("firstName", () => {
  it("keeps compound given names together", () => {
    expect(firstName("Abd Samad Oyewole")).toBe("Abd Samad");
    expect(firstName("Abdul Rahman Bello")).toBe("Abdul Rahman");
  });
  it("uses the first word otherwise", () => {
    expect(firstName("Imran Buhari")).toBe("Imran");
    expect(firstName("Ada")).toBe("Ada");
    expect(firstName("  ")).toBe("there");
  });
});
