import { describe, expect, it } from "vitest";
import { firstErrors, registerSchema } from "@/features/auth/schemas";

const good = {
  fullName: "Amina Bello", email: "Amina@Gmail.com", password: "studyhard26", confirmPassword: "studyhard26",
  departmentId: "6f9619ff-8b86-4d11-b42d-00c04fc964ff", level: "300", terms: "on",
};
const errs = (o: object) => { const r = registerSchema.safeParse(o); return r.success ? {} : firstErrors(r.error); };

describe("registerSchema", () => {
  it("accepts a valid form and normalises email", () => {
    const r = registerSchema.parse(good);
    expect(r.email).toBe("amina@gmail.com");
    expect(r.level).toBe(300);
  });
  it("rejects missing required fields (all with readable messages)", () => {
    const e = errs({});
    for (const k of ["fullName", "email", "password", "confirmPassword", "departmentId", "level", "terms"]) expect(e[k], k).not.toMatch(/Invalid input|expected/);
    expect(e.departmentId).toBe("Choose your department");
  });
  it("flags invalid email", () => expect(errs({ ...good, email: "amina.bello@gmail" }).email).toMatch(/full email/));
  it("flags password mismatch", () => expect(errs({ ...good, confirmPassword: "studyhard27" }).confirmPassword).toMatch(/match/));
  it.each([["short1a", /8 characters/], ["onlyletters", /number/], ["12345678", /letter/]])("password %s", (pw, msg) =>
    expect(errs({ ...good, password: pw, confirmPassword: pw }).password).toMatch(msg));
  it("rejects a level that isn't offered", () => expect(errs({ ...good, level: "600" }).level).toBeTruthy());
  it("requires terms", () => expect(errs({ ...good, terms: undefined }).terms).toBeTruthy());
});
