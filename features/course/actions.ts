"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** Add or remove a course from the student's My Courses (RLS: own rows only). */
export async function setInMyCourses(courseId: string, add: boolean): Promise<{ ok: boolean; inCourses: boolean }> {
  const id = z.string().uuid().safeParse(courseId);
  if (!id.success) return { ok: false, inCourses: !add };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, inCourses: !add };
  const { error } = add
    ? await supabase.from("student_courses").upsert({ student_id: user.id, course_id: id.data }, { onConflict: "student_id,course_id", ignoreDuplicates: true })
    : await supabase.from("student_courses").delete().eq("student_id", user.id).eq("course_id", id.data);
  if (error) return { ok: false, inCourses: !add };
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { ok: true, inCourses: add };
}
