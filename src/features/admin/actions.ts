"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type AdminUserRow = {
  id: string;
  email: string | null;
  fullName: string;
  firstName: string;
  city: string | null;
  currency: string;
  createdAt: string;
  lastSignInAt: string | null;
  enabledModules: string[];
  isAdmin: boolean;
};

export type AdminMovementRow = {
  id: string;
  userEmail: string | null;
  kind: "expense" | "income";
  title: string;
  amount: number;
  currency: string;
  category: string | null;
  account: string | null;
  date: string;
};

export type AdminOverview = {
  users: AdminUserRow[];
  movements: AdminMovementRow[];
};

export async function getAdminOverview(): Promise<
  AdminOverview | { error: string }
> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return { error: "unauthorized" };

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (!adminRow) return { error: "forbidden" };

  const admin = createAdminClient();
  if (!admin) return { error: "admin client not configured" };

  const [
    usersRes,
    profilesRes,
    prefsRes,
    expensesRes,
    incomeRes,
    accountsRes,
    categoriesRes,
  ] = await Promise.all([
    admin.auth.admin.listUsers(),
    admin.from("profiles").select("*"),
    admin.from("user_preferences").select("user_id, enabled_modules, currency"),
    admin
      .from("expenses")
      .select("*")
      .order("expense_date", { ascending: false })
      .limit(300),
    admin
      .from("income")
      .select("*")
      .order("income_date", { ascending: false })
      .limit(300),
    admin.from("financial_accounts").select("id, name"),
    admin.from("financial_categories").select("id, name"),
  ]);

  const adminIds = new Set(
    (await admin.from("admin_users").select("id")).data?.map(
      (r: { id: string }) => r.id
    ) ?? []
  );

  const profileByUser = new Map(
    ((profilesRes.data ?? []) as Array<{
      id: string;
      full_name: string;
      first_name: string;
      city: string | null;
      currency: string | null;
    }>).map((p) => [p.id, p])
  );

  const prefsByUser = new Map(
    ((prefsRes.data ?? []) as Array<{
      user_id: string;
      enabled_modules: string[] | null;
      currency: string | null;
    }>).map((p) => [p.user_id, p])
  );

  const accountName = new Map(
    ((accountsRes.data ?? []) as Array<{ id: string; name: string }>).map(
      (a) => [a.id, a.name]
    )
  );

  const categoryName = new Map(
    ((categoriesRes.data ?? []) as Array<{ id: string; name: string }>).map(
      (c) => [c.id, c.name]
    )
  );

  const emailById = new Map<string, string | null>();
  const users: AdminUserRow[] = ((usersRes.data?.users as
    | Array<{
        id: string;
        email: string | null;
        created_at: string;
        last_sign_in_at: string | null;
      }>
    | undefined) ?? []).map((u) => {
    const profile = profileByUser.get(u.id);
    const prefs = prefsByUser.get(u.id);
    emailById.set(u.id, u.email ?? null);
    return {
      id: u.id,
      email: u.email ?? null,
      fullName: profile?.full_name ?? "",
      firstName: profile?.first_name ?? "",
      city: profile?.city ?? null,
      currency: profile?.currency ?? prefs?.currency ?? "EUR",
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at ?? null,
      enabledModules: prefs?.enabled_modules ?? [],
      isAdmin: adminIds.has(u.id),
    };
  });

  const expenseRows = (expensesRes.data ?? []) as Array<{
    id: string;
    user_id: string;
    title: string;
    amount: number;
    expense_date: string;
    category_id: string | null;
    account_id: string | null;
    currency: string | null;
  }>;

  const incomeRows = (incomeRes.data ?? []) as Array<{
    id: string;
    user_id: string;
    title: string;
    amount: number;
    income_date: string;
    category_id: string | null;
    account_id: string | null;
    currency: string | null;
  }>;

  const movements: AdminMovementRow[] = [
    ...expenseRows.map((e) => ({
      id: e.id,
      userEmail: emailById.get(e.user_id) ?? null,
      kind: "expense" as const,
      title: e.title,
      amount: Number(e.amount),
      currency: e.currency ?? "EUR",
      category: e.category_id ? categoryName.get(e.category_id) ?? null : null,
      account: e.account_id ? accountName.get(e.account_id) ?? null : null,
      date: e.expense_date,
    })),
    ...incomeRows.map((i) => ({
      id: i.id,
      userEmail: emailById.get(i.user_id) ?? null,
      kind: "income" as const,
      title: i.title,
      amount: Number(i.amount),
      currency: i.currency ?? "EUR",
      category: i.category_id ? categoryName.get(i.category_id) ?? null : null,
      account: i.account_id ? accountName.get(i.account_id) ?? null : null,
      date: i.income_date,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return { users, movements };
}
