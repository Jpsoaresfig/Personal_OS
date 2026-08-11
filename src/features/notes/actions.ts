"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

export async function createNote(input: {
  title?: string;
  content: string;
  category?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const content = input.content.trim();
  if (!content) return { ok: false, error: "content required" };

  const { error } = await supabase.from("notes").insert({
    user_id: user.id,
    title: input.title?.trim() || content.slice(0, 40),
    content,
    category: input.category?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateNote(
  id: string,
  input: { title?: string; content?: string; category?: string | null; pinned?: boolean }
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title.trim() || "Sem título";
  if (input.content !== undefined) updates.content = input.content;
  if (input.category !== undefined) updates.category = input.category?.trim() || null;
  if (input.pinned !== undefined) updates.pinned = input.pinned;

  const { error } = await supabase.from("notes").update(updates).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteNote(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}