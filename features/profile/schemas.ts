import { z } from "zod";
import { passwordSchema } from "@/features/auth/schemas";
import { profileStepSchema } from "@/features/onboarding/schemas";

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/** Name, department, level — role is deliberately absent (never editable by students). */
export const profileEditSchema = profileStepSchema.extend({
  avatarPath: z.string().max(200).optional().or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string("Enter your current password").min(1, "Enter your current password"),
    password: passwordSchema,
    confirmPassword: z.string("Confirm your new password").min(1, "Confirm your new password"),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don’t match" })
  .refine((d) => d.password !== d.currentPassword, { path: ["password"], message: "Choose a password different from your current one" });
