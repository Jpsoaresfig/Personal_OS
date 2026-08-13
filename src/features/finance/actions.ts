"use server";

import { revalidatePath } from "next/cache";

import { requireAuth } from "@/lib/server-guard";
import type { ActionResult } from "@/types/action";

async function getProfileCurrency(
  supabase: NonNullable<Awaited<ReturnType<typeof requireAuth>>>["supabase"],
  userId: string
): Promise<string> {
  const { data } = await supabase
    .from("profiles")
    .select("currency")
    .eq("id", userId)
    .maybeSingle();
  return data?.currency ?? "EUR";
}

export type ExpenseInput = {
  amount: number;
  category_id?: string | null;
  description?: string | null;
  expense_date: string;
  payment_method?: string | null;
  notes?: string | null;
};

export type IncomeInput = {
  amount: number;
  category_id?: string | null;
  description?: string | null;
  income_date: string;
  source?: string | null;
};

export async function createExpense(input: ExpenseInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  if (!input.amount || input.amount <= 0) {
    return { ok: false, error: "invalid amount" };
  }

  const currency = await getProfileCurrency(supabase, user.id);

  const { error } = await supabase.from("expenses").insert({
    user_id: user.id,
    amount: input.amount,
    currency,
    category_id: input.category_id || null,
    description: input.description?.trim() || null,
    expense_date: input.expense_date,
    payment_method: input.payment_method?.trim() || null,
    notes: input.notes?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createIncome(input: IncomeInput): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  if (!input.amount || input.amount <= 0) {
    return { ok: false, error: "invalid amount" };
  }

  const currency = await getProfileCurrency(supabase, user.id);

  const { error } = await supabase.from("income").insert({
    user_id: user.id,
    amount: input.amount,
    currency,
    category_id: input.category_id || null,
    description: input.description?.trim() || null,
    income_date: input.income_date,
    source: input.source?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteIncome(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("income").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markBillPaid(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase
    .from("bills")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteBill(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("bills").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createRecurringBill(input: {
  name: string;
  amount: number;
  frequency: "weekly" | "monthly" | "yearly" | "custom";
  day_of_month?: number | null;
  category_id?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };
  if (!input.amount || input.amount <= 0) {
    return { ok: false, error: "invalid amount" };
  }

  const currency = await getProfileCurrency(supabase, user.id);

  const { error } = await supabase.from("recurring_bills").insert({
    user_id: user.id,
    name,
    amount: input.amount,
    currency,
    frequency: input.frequency,
    day_of_month: input.day_of_month || null,
    category_id: input.category_id || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteRecurringBill(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("recurring_bills").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createFinancialCategory(input: {
  name: string;
  type: "expense" | "income";
  color?: string | null;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase.from("financial_categories").insert({
    user_id: user.id,
    name,
    type: input.type,
    color: input.color || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createAccount(input: {
  name: string;
  type: "checking" | "cash" | "savings" | "credit_card";
  currency: string;
  balance?: number;
}): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase.from("financial_accounts").insert({
    user_id: user.id,
    name,
    type: input.type,
    currency: input.currency,
    balance: input.balance ?? 0,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateAccount(
  id: string,
  input: {
    name: string;
    type: "checking" | "cash" | "savings" | "credit_card";
    currency: string;
    balance: number;
  }
): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase, user } = auth;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "name required" };

  const { error } = await supabase
    .from("financial_accounts")
    .update({
      name,
      type: input.type,
      currency: input.currency,
      balance: input.balance,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  const auth = await requireAuth();
  if (!auth) return { ok: false, error: "unauthorized" };
  const { supabase } = auth;

  const { error } = await supabase.from("financial_accounts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
