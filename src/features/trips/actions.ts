"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

export async function createTrip(input: {
  destination: string;
  start_date: string;
  end_date: string;
  departure_time?: string | null;
  return_time?: string | null;
  budget?: number | null;
  currency: string;
  notes?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const destination = input.destination.trim();
  if (!destination) return { ok: false, error: "destination required" };

  const { error } = await supabase.from("trips").insert({
    user_id: user.id,
    destination,
    start_date: input.start_date,
    end_date: input.end_date,
    departure_time: input.departure_time || null,
    return_time: input.return_time || null,
    budget: input.budget ?? null,
    currency: input.currency,
    notes: input.notes?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTrip(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("trips").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateTripStatus(
  id: string,
  status: "planned" | "ongoing" | "completed" | "cancelled"
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("trips").update({ status }).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateTrip(
  id: string,
  input: {
    destination: string;
    start_date: string;
    end_date: string;
    departure_time?: string | null;
    return_time?: string | null;
    budget?: number | null;
    currency: string;
    notes?: string | null;
  }
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const destination = input.destination.trim();
  if (!destination) return { ok: false, error: "destination required" };

  const { error } = await supabase
    .from("trips")
    .update({
      destination,
      start_date: input.start_date,
      end_date: input.end_date,
      departure_time: input.departure_time || null,
      return_time: input.return_time || null,
      budget: input.budget ?? null,
      currency: input.currency,
      notes: input.notes?.trim() || null,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createTripItem(input: {
  trip_id: string;
  type: "flight" | "hotel" | "activity" | "reservation" | "document" | "other";
  title: string;
  details?: string | null;
  cost?: number | null;
  currency: string;
  at_time?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return { ok: false, error: "title required" };

  const { error } = await supabase.from("trip_items").insert({
    user_id: user.id,
    trip_id: input.trip_id,
    type: input.type,
    title,
    details: input.details?.trim() || null,
    cost: input.cost ?? null,
    currency: input.currency,
    at_time: input.at_time || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTripItem(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("trip_items").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}