"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { firstErrors } from "@/features/auth/schemas";
import { coursesStepSchema, profileStepSchema } from "./schemas";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");
  return { supabase, user };
}

export type ProfileStepState = { status: "idle" } | { status: "error"; fieldErrors?: Record<string, string>; formError?: string };

export async function saveProfileStep(_prev: ProfileStepState, formData: FormData): Promise<ProfileStepState> {
  const parsed = profileStepSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: firstErrors(parsed.error) };
  const { supabase, user } = await requireUser();
  const { fullName, departmentId, level } = parsed.data;
  const { error } = await supabase.from("profiles").update({ full_name: fullName, department_id: departmentId, level }).eq("id", user.id);
  if (error) return { status: "error", formError: "We couldn’t save your details. Please try again." };
  redirect("/onboarding?step=2");
}

export type CoursesStepState = { status: "idle" } | { status: "error"; formError: string };

/** Replaces the student's course selection with exactly the given ids. */
export async function saveCourses(courseIds: string[], from: "onboarding" | "profile" = "onboarding"): Promise<CoursesStepState | void> {
  const parsed = coursesStepSchema.safeParse(courseIds);
  if (!parsed.success) return { status: "error", formError: "Your course selection couldn’t be saved." };
  const { supabase, user } = await requireUser();
  const ids = [...new Set(parsed.data)];

  const del = supabase.from("student_courses").delete().eq("student_id", user.id);
  const { error: delErr } = ids.length ? await del.not("course_id", "in", `(${ids.join(",")})`) : await del;
  if (delErr) return { status: "error", formError: "We couldn’t save your courses. Please try again." };
  if (ids.length) {
    const { error } = await supabase.from("student_courses")
      .upsert(ids.map((course_id) => ({ student_id: user.id, course_id })), { onConflict: "student_id,course_id", ignoreDuplicates: true });
    if (error) return { status: "error", formError: "We couldn’t save your courses. Please try again." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  redirect(from === "profile" ? "/profile?saved=courses" : "/onboarding?step=3");
}

/** Finish or skip: either way the student is never sent back to onboarding. */
export async function completeOnboarding() {
  const { supabase, user } = await requireUser();
  await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
