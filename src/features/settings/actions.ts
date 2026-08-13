"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getExchangeRate, round2 } from "@/lib/currency";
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
      currency: data.currency.trim().toUpperCase(),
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

  const nextCurrency = data.currency.trim().toUpperCase();

  const { data: profile } = await supabase
    .from("profiles")
    .select("currency")
    .eq("id", user.id)
    .maybeSingle();

  const currentCurrency = profile?.currency ?? "EUR";

  if (currentCurrency !== nextCurrency) {
    const rate = await getExchangeRate(currentCurrency, nextCurrency);
    if (rate === null) {
      return {
        ok: false,
        error:
          "Não foi possível obter a taxa de câmbio atual. Sua moeda não foi alterada, tente novamente em instantes.",
      };
    }
    await convertUserFinances(supabase, user.id, currentCurrency, nextCurrency, rate);
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: data.firstName.trim(),
      full_name: data.fullName.trim(),
      city: data.city?.trim() || null,
      university: data.university?.trim() || null,
      course: data.course?.trim() || null,
      currency: nextCurrency,
      timezone: data.timezone,
    })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

async function convertUserFinances(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  userId: string,
  from: string,
  to: string,
  rate: number
) {
  const accounts = await supabase
    .from("financial_accounts")
    .select("id, balance")
    .eq("user_id", userId)
    .eq("currency", from);
  for (const account of accounts.data ?? []) {
    await supabase
      .from("financial_accounts")
      .update({ balance: round2(Number(account.balance) * rate), currency: to })
      .eq("id", account.id);
  }

  const expenses = await supabase
    .from("expenses")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("currency", from);
  for (const expense of expenses.data ?? []) {
    await supabase
      .from("expenses")
      .update({ amount: round2(Number(expense.amount) * rate), currency: to })
      .eq("id", expense.id);
  }

  const income = await supabase
    .from("income")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("currency", from);
  for (const entry of income.data ?? []) {
    await supabase
      .from("income")
      .update({ amount: round2(Number(entry.amount) * rate), currency: to })
      .eq("id", entry.id);
  }

  const recurringBills = await supabase
    .from("recurring_bills")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("currency", from);
  for (const bill of recurringBills.data ?? []) {
    await supabase
      .from("recurring_bills")
      .update({ amount: round2(Number(bill.amount) * rate), currency: to })
      .eq("id", bill.id);
  }

  const bills = await supabase
    .from("bills")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("currency", from);
  for (const bill of bills.data ?? []) {
    await supabase
      .from("bills")
      .update({ amount: round2(Number(bill.amount) * rate), currency: to })
      .eq("id", bill.id);
  }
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
