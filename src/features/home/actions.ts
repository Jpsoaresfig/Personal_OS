"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

export async function createHomeTask(input: {
  title: string;
  area?: string | null;
  due_at?: string | null;
  frequency?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase.from("home_tasks").insert({
    user_id: user.id,
    title,
    area: input.area?.trim() || null,
    due_at: input.due_at || null,
    frequency: input.frequency?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleHomeTask(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const { data: task } = await supabase
    .from("home_tasks")
    .select("title, area, due_at, frequency, done")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!task) return { ok: false, error: "not found" };

  const newDone = !task.done;
  const { error } = await supabase
    .from("home_tasks")
    .update({
      done: newDone,
      completed_at: newDone ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  if (newDone && task.frequency) {
    const base = task.due_at ? new Date(task.due_at) : new Date();
    let next = nextOccurrence(task.frequency, base);
    const nowMs = Date.now();
    let guard = 0;
    while (next.getTime() <= nowMs && guard < 120) {
      next = nextOccurrence(task.frequency, next);
      guard++;
    }
    await supabase.from("home_tasks").insert({
      user_id: user.id,
      title: task.title,
      area: task.area,
      frequency: task.frequency,
      due_at: next.toISOString(),
      done: false,
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

function nextOccurrence(frequency: string, from: Date): Date {
  const next = new Date(from);
  if (frequency === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "monthly") {
    const day = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + 1);
    const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(day, last));
  }
  return next;
}

export async function deleteHomeTask(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("home_tasks").delete().eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createMaintenanceItem(input: {
  title: string;
  category?: string | null;
  next_due?: string | null;
  notes?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase.from("maintenance_items").insert({
    user_id: user.id,
    title,
    category: input.category?.trim() || null,
    next_due: input.next_due || null,
    notes: input.notes?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function completeMaintenance(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const now = new Date().toISOString().slice(0, 10);
  const { error } = await supabase
    .from("maintenance_items")
    .update({ last_done: now, next_due: null })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMaintenanceItem(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("maintenance_items").delete().eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}