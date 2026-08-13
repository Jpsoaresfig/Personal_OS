"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

export type EventInput = {
  title: string;
  description?: string | null;
  start: string;
  end?: string | null;
  all_day: boolean;
  location?: string | null;
  category?: string | null;
  color?: string | null;
  reminderMinutes?: number | null;
};

export async function createEvent(input: EventInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { data: event, error } = await supabase
    .from("events")
    .insert({
      user_id: user.id,
      title,
      description: input.description?.trim() || null,
      start_at: input.start,
      end_at: input.end || null,
      all_day: input.all_day,
      location: input.location?.trim() || null,
      category: input.category?.trim() || null,
      color: input.color || null,
    })
    .select("id")
    .single();

  if (error || !event) {
    return { ok: false, error: error?.message ?? "failed" };
  }

  if (input.reminderMinutes && !input.all_day) {
    const remindAt = new Date(new Date(input.start).getTime() - input.reminderMinutes * 60000);
    await supabase.from("reminders").insert({
      user_id: user.id,
      entity_type: "event",
      entity_id: event.id,
      remind_at: remindAt.toISOString(),
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateEvent(
  id: string,
  input: EventInput
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase
    .from("events")
    .update({
      title,
      description: input.description?.trim() || null,
      start_at: input.start,
      end_at: input.end || null,
      all_day: input.all_day,
      location: input.location?.trim() || null,
      category: input.category?.trim() || null,
      color: input.color || null,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markEventDone(
  id: string,
  done: boolean
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const { error } = await supabase
    .from("events")
    .update({ done })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  await supabase.from("reminders").delete().eq("entity_type", "event").eq("entity_id", id);
  const { error } = await supabase.from("events").delete().eq("id", id).eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
