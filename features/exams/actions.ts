"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { examDateToIso } from "@/lib/study/focus";

type Result = { ok: true } | { ok: false; error: string };
const schema = z.object({ courseId: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date") });

export async function saveExam(input: { courseId: string; date: string }): Promise<Result> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Pick a valid date" };
  const iso = examDateToIso(p.data.date);
  if (Number.isNaN(Date.parse(iso))) return { ok: false, error: "Pick a valid date" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };
  // Partial unique index → no ON CONFLICT target; replace the student's own row instead.
  const del = await supabase.from("exams").delete().eq("course_id", p.data.courseId).eq("student_id", user.id);
  const { error } = del.error ? del : await supabase.from("exams").insert({ course_id: p.data.courseId, student_id: user.id, exam_at: iso });
  if (error) return { ok: false, error: "We couldn’t save that date. Please try again." };
  revalidatePath("/dashboard"); revalidatePath("/exams");
  return { ok: true };
}

export async function removeExam(courseId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(courseId).success) return { ok: false, error: "Invalid course." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { error } = await supabase.from("exams").delete().eq("course_id", courseId).eq("student_id", user.id);
  if (error) return { ok: false, error: "We couldn’t remove that date. Please try again." };
  revalidatePath("/dashboard"); revalidatePath("/exams");
  return { ok: true };
}
