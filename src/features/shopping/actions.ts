"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

export async function createShoppingList(name: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "name required" };

  const { error } = await supabase.from("shopping_lists").insert({
    user_id: user.id,
    name: trimmed,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createShoppingItem(input: {
  name: string;
  list_id: string;
  quantity?: number;
  category?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase.from("shopping_items").insert({
    user_id: user.id,
    list_id: input.list_id,
    name,
    quantity: input.quantity ?? 1,
    category: input.category?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleShoppingItem(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const { data: item } = await supabase
    .from("shopping_items")
    .select("checked")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!item) return { ok: false, error: "not found" };

  const { error } = await supabase
    .from("shopping_items")
    .update({ checked: !item.checked })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteShoppingItem(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteShoppingList(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("shopping_lists").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}