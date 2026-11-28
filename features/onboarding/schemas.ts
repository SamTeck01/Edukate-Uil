import { z } from "zod";
import { LEVELS } from "@/features/auth/schemas";

export const profileStepSchema = z.object({
  fullName: z.string("Enter your full name").trim().min(2, "Enter your full name").max(80, "Name is too long"),
  departmentId: z.string("Choose your department").uuid("Choose your department"),
  level: z.coerce.number("Choose your level").refine((l) => (LEVELS as readonly number[]).includes(l), "Choose your level"),
});

export const coursesStepSchema = z.array(z.string().uuid()).max(30, "Choose at most 30 courses");
