"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import type { ActionResult } from "@/types/action";

export async function completeOnboarding(data: {
  firstName: string;
  city?: string;
  currency: string;
  timezone: string;
  enabledModules: string[];
}): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return { ok: false, error: "unauthorized" };

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: data.firstName.trim(),
      city: data.city?.trim() || null,
      currency: data.currency,
      timezone: data.timezone,
    })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };

  const { error: prefsError } = await supabase
    .from("user_preferences")
    .update({ enabled_modules: data.enabledModules })
    .eq("user_id", user.id);

  if (prefsError) return { ok: false, error: prefsError.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateProfile(data: {
  firstName: string;
  fullName: string;
  city?: string | null;
  university?: string | null;
  course?: string | null;
  currency: string;
  timezone: string;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return { ok: false, error: "unauthorized" };

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: data.firstName.trim(),
      full_name: data.fullName.trim(),
      city: data.city?.trim() || null,
      university: data.university?.trim() || null,
      course: data.course?.trim() || null,
      currency: data.currency,
      timezone: data.timezone,
    })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updatePreferences(data: {
  aiProactive: boolean;
  aiSuggestions: boolean;
  financialAlerts: boolean;
  academicAlerts: boolean;
  weeklyGoalMinutes: number;
  enabledModules: string[];
}): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return { ok: false, error: "unauthorized" };

  const { error } = await supabase
    .from("user_preferences")
    .update({
      ai_proactive: data.aiProactive,
      ai_suggestions: data.aiSuggestions,
      financial_alerts: data.financialAlerts,
      academic_alerts: data.academicAlerts,
      weekly_goal_minutes: data.weeklyGoalMinutes,
      enabled_modules: data.enabledModules,
    })
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
