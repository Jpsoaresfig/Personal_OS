"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";
import type { TaskPriority, TaskStatus } from "@/types/database";

export type TaskInput = {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at?: string | null;
  estimated_minutes?: number | null;
  color?: string | null;
  category_id?: string | null;
  subtasks?: { title: string }[];
};

export async function createTask(input: TaskInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const subtasks = (input.subtasks ?? [])
    .map((s) => s.title.trim())
    .filter(Boolean);

  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title,
      description: input.description?.trim() || null,
      status: input.status,
      priority: input.priority,
      due_at: input.due_at || null,
      estimated_minutes: input.estimated_minutes || null,
      color: input.color || null,
      category_id: input.category_id || null,
      position: 0,
    })
    .select("id")
    .single();

  if (error || !task) return { ok: false, error: error?.message ?? "failed" };

  if (subtasks.length > 0) {
    await supabase.from("task_subtasks").insert(
      subtasks.map((s, i) => ({
        task_id: task.id,
        user_id: user.id,
        title: s,
        position: i,
      }))
    );
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateTask(
  id: string,
  input: TaskInput
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase
    .from("tasks")
    .update({
      title,
      description: input.description?.trim() || null,
      status: input.status,
      priority: input.priority,
      due_at: input.due_at || null,
      estimated_minutes: input.estimated_minutes || null,
      color: input.color || null,
      category_id: input.category_id || null,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await supabase.from("task_subtasks").delete().eq("task_id", id);

  const subtasks = (input.subtasks ?? [])
    .map((s) => s.title.trim())
    .filter(Boolean);
  if (subtasks.length > 0) {
    const user = auth.user;
    await supabase.from("task_subtasks").insert(
      subtasks.map((s, i) => ({
        task_id: id,
        user_id: user.id,
        title: s,
        position: i,
      }))
    );
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleTask(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("status")
    .eq("id", id)
    .single();

  if (fetchError || !task) {
    return { ok: false, error: fetchError?.message ?? "not found" };
  }

  const isDone = task.status === "done";
  const { error } = await supabase
    .from("tasks")
    .update({
      status: isDone ? "todo" : "done",
      completed_at: isDone ? null : new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function moveTask(
  id: string,
  status: TaskStatus
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleSubtask(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { data: subtask, error: fetchError } = await supabase
    .from("task_subtasks")
    .select("done")
    .eq("id", id)
    .single();

  if (fetchError || !subtask) {
    return { ok: false, error: fetchError?.message ?? "not found" };
  }

  const { error } = await supabase
    .from("task_subtasks")
    .update({ done: !subtask.done })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createTaskCategory(input: {
  name: string;
  color?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase
    .from("task_categories")
    .insert({ user_id: user.id, name, color: input.color || null });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
