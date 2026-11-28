import { z } from "zod";

export const LEVELS = [100, 200, 300, 400, 500] as const;

/** Password rules shown to the user (S02): 8+ characters, a letter, a number. */
export const PASSWORD_RULES = [
  { id: "len", label: "8+ characters", test: (p: string) => p.length >= 8 },
  { id: "letter", label: "A letter", test: (p: string) => /[A-Za-z]/.test(p) },
  { id: "number", label: "A number", test: (p: string) => /\d/.test(p) },
] as const;

export const passwordSchema = z
  .string("Enter a password")
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

export const registerSchema = z
  .object({
    fullName: z.string("Enter your full name").trim().min(2, "Enter your full name").max(80, "Name is too long"),
    email: z.string("Enter your email address").trim().toLowerCase().min(1, "Enter your email address").email("Enter a full email address, like name@gmail.com"),
    password: passwordSchema,
    confirmPassword: z.string("Confirm your password").min(1, "Confirm your password"),
    departmentId: z.string("Choose your department").uuid("Choose your department"),
    level: z.coerce.number("Choose your level").refine((l) => (LEVELS as readonly number[]).includes(l), "Choose your level"),
    terms: z.literal("on", { message: "You need to agree to the terms and privacy policy" }),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don’t match" });

export type RegisterInput = z.input<typeof registerSchema>;
export type FieldErrors = Partial<Record<keyof RegisterInput, string>>;

/** First error per field, for display. */
export function firstErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export const loginSchema = z.object({
  email: z.string("Enter your email address").trim().toLowerCase().min(1, "Enter your email address").email("Enter a full email address, like name@gmail.com"),
  password: z.string("Enter your password").min(1, "Enter your password"),
});

export const forgotSchema = z.object({
  email: z.string("Enter your email address").trim().toLowerCase().min(1, "Enter your email address").email("Enter a full email address, like name@gmail.com"),
});

export const resetSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string("Confirm your password").min(1, "Confirm your password") })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don’t match" });
