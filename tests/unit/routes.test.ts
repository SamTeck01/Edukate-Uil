import { describe, expect, it } from "vitest";
import { decideRoute, safeNext } from "@/lib/supabase/routes";

describe("decideRoute", () => {
  it("sends signed-out users from protected routes to login with next", () => {
    expect(decideRoute("/dashboard", "?x=1", false, null)).toEqual({ redirect: "/login?next=%2Fdashboard%3Fx%3D1" });
    expect(decideRoute("/courses/PHY101", "", false, null)?.redirect).toBe("/login?next=%2Fcourses%2FPHY101");
  });
  it("lets signed-out users see public and auth pages", () => {
    expect(decideRoute("/", "", false, null)).toBeNull();
    expect(decideRoute("/", "", true, null)).toEqual({ redirect: "/dashboard" });
    expect(decideRoute("/login", "", false, null)).toBeNull();
    expect(decideRoute("/dashboards-info", "", false, null)).toBeNull();
  });
  it("protects /admin", () => {
    expect(decideRoute("/admin/review", "", false, null)?.redirect).toBe("/login?next=%2Fadmin%2Freview");
  });
  it("bounces signed-in users away from login/register", () => {
    expect(decideRoute("/login", "", true, null)).toEqual({ redirect: "/dashboard" });
    expect(decideRoute("/register", "", true, "/library")).toEqual({ redirect: "/library" });
  });
  it("lets signed-in users reach protected routes", () => {
    expect(decideRoute("/dashboard", "", true, null)).toBeNull();
  });
});

describe("safeNext", () => {
  it("rejects external or protocol-relative targets", () => {
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.com")).toBe("/dashboard");
    expect(safeNext("/library?q=a")).toBe("/library?q=a");
  });
});
