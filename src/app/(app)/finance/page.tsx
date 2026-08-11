import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { FinanceView } from "@/features/finance/finance-view";
import type {
  Bill,
  Expense,
  FinancialAccount,
  FinancialCategory,
  Income,
  RecurringBill,
} from "@/types/database";

export const metadata: Metadata = { title: "Finanças" };

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { new: isNew } = await searchParams;
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let accounts: FinancialAccount[] = [];
  let expenses: Expense[] = [];
  let income: Income[] = [];
  let categories: FinancialCategory[] = [];
  let bills: Bill[] = [];
  let recurringBills: RecurringBill[] = [];
  let currency = "EUR";

  const supabase = await createClient();
  if (supabase && user) {
    const [
      accountsRes,
      expensesRes,
      incomeRes,
      categoriesRes,
      billsRes,
      recurringRes,
      profileRes,
    ] = await Promise.all([
      supabase
        .from("financial_accounts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at"),
      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("expense_date", { ascending: false })
        .limit(300),
      supabase
        .from("income")
        .select("*")
        .eq("user_id", user.id)
        .order("income_date", { ascending: false })
        .limit(300),
      supabase
        .from("financial_categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name"),
      supabase
        .from("bills")
        .select("*")
        .eq("user_id", user.id)
        .order("due_date"),
      supabase
        .from("recurring_bills")
        .select("*")
        .eq("user_id", user.id)
        .order("name"),
      supabase.from("profiles").select("currency").eq("id", user.id).maybeSingle(),
    ]);

    accounts = (accountsRes.data ?? []) as FinancialAccount[];
    expenses = (expensesRes.data ?? []) as Expense[];
    income = (incomeRes.data ?? []) as Income[];
    categories = (categoriesRes.data ?? []) as FinancialCategory[];
    bills = (billsRes.data ?? []) as Bill[];
    recurringBills = (recurringRes.data ?? []) as RecurringBill[];
    currency = profileRes.data?.currency ?? "EUR";
  }

  return (
    <div>
      <PageHeader title={dict.nav.finance} />
      <FinanceView
        accounts={accounts}
        expenses={expenses}
        income={income}
        categories={categories}
        bills={bills}
        recurringBills={recurringBills}
        initialExpense={isNew === "expense"}
        currency={currency}
        locale={locale}
      />
    </div>
  );
}
