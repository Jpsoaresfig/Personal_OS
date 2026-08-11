"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";
import type { Assignment, ScheduleSlot } from "@/types/database";

export type SubjectInput = {
  name: string;
  professor?: string | null;
  room?: string | null;
  credits?: number | null;
  semester?: string | null;
  color?: string | null;
  schedule?: ScheduleSlot[];
};

export async function createSubject(input: SubjectInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase.from("subjects").insert({
    user_id: user.id,
    name,
    professor: input.professor?.trim() || null,
    room: input.room?.trim() || null,
    credits: input.credits || null,
    semester: input.semester?.trim() || null,
    color: input.color || null,
    schedule: input.schedule ?? [],
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateSubject(
  id: string,
  input: SubjectInput
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase
    .from("subjects")
    .update({
      name,
      professor: input.professor?.trim() || null,
      room: input.room?.trim() || null,
      credits: input.credits || null,
      semester: input.semester?.trim() || null,
      color: input.color || null,
      schedule: input.schedule ?? [],
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteSubject(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("subjects").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export type AssignmentInput = {
  title: string;
  description?: string | null;
  subject_id?: string | null;
  due_at?: string | null;
  status: Assignment["status"];
  priority: "low" | "medium" | "high" | "urgent";
};

export async function createAssignment(input: AssignmentInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase.from("assignments").insert({
    user_id: user.id,
    title,
    description: input.description?.trim() || null,
    subject_id: input.subject_id || null,
    due_at: input.due_at || null,
    status: input.status,
    priority: input.priority,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateAssignment(
  id: string,
  input: AssignmentInput
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase
    .from("assignments")
    .update({
      title,
      description: input.description?.trim() || null,
      subject_id: input.subject_id || null,
      due_at: input.due_at || null,
      status: input.status,
      priority: input.priority,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAssignment(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("assignments").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export type ExamInput = {
  title: string;
  subject_id?: string | null;
  exam_date: string;
  start_at?: string | null;
  location?: string | null;
  content?: string | null;
};

export async function createExam(input: ExamInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase.from("exams").insert({
    user_id: user.id,
    title,
    subject_id: input.subject_id || null,
    exam_date: input.exam_date,
    start_at: input.start_at || null,
    location: input.location?.trim() || null,
    content: input.content?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteExam(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("exams").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export type StudySessionInput = {
  subject_id?: string | null;
  topic?: string | null;
  duration_minutes: number;
  studied_at: string;
  productivity?: number | null;
  notes?: string | null;
};

export async function createStudySession(input: StudySessionInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  if (!input.duration_minutes || input.duration_minutes <= 0) {
    return { ok: false, error: "invalid duration" };
  }

  const { error } = await supabase.from("study_sessions").insert({
    user_id: user.id,
    subject_id: input.subject_id || null,
    topic: input.topic?.trim() || null,
    duration_minutes: input.duration_minutes,
    studied_at: input.studied_at,
    productivity: input.productivity || null,
    notes: input.notes?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteStudySession(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("study_sessions").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
