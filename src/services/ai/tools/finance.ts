import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, ok, runSafely } from "./helpers";

async function resolveCategoryId(
  userId: string,
  category: string | undefined,
  type: "expense" | "income"
): Promise<string | null> {
  if (!category) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("financial_categories")
    .select("id")
    .eq("user_id", userId)
    .ilike("name", category)
    .eq("type", type)
    .maybeSingle();
  if (data) return data.id;
  const { data: created } = await supabase
    .from("financial_categories")
    .insert({ user_id: userId, name: category, type })
    .select("id")
    .single();
  return created?.id ?? null;
}

function monthRangeUtc(timezone: string): { from: string; to: string } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
  const from = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, 1));
  const nextYear = Number(parts.month) === 12 ? Number(parts.year) + 1 : Number(parts.year);
  const nextMonth = Number(parts.month) === 12 ? 0 : Number(parts.month);
  const to = new Date(Date.UTC(nextYear, nextMonth, 1));
  return { from: from.toISOString(), to: to.toISOString() };
}

const expenseSchema = z.object({
  amount: z.number().positive().describe("Valor em número, ex: 12.5"),
  category: z.string().optional().describe("Nome da categoria"),
  description: z.string().optional(),
  expense_date: z
    .string()
    .optional()
    .describe('Data da despesa em ISO, ex: "2026-08-12"'),
  payment_method: z.string().optional(),
});

export const financeTools = [
  defineTool({
    name: "create_expense",
    description:
      "Registra uma despesa do usuário. Use para 'gastei X com Y', 'comprei Z'. Moeda é a do usuário.",
    schema: expenseSchema,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const categoryId = await resolveCategoryId(
          ctx.userId,
          args.category as string | undefined,
          "expense"
        );
        const { data, error } = await supabase
          .from("expenses")
          .insert({
            user_id: ctx.userId,
            category_id: categoryId,
            amount: args.amount,
            currency: ctx.currency,
            description: args.description ?? null,
            expense_date: args.expense_date ?? new Date().toISOString().slice(0, 10),
            payment_method: args.payment_method ?? null,
          })
          .select("id, amount, description, expense_date")
          .single();
        if (error) return err(error.message);
        return ok(data, "Despesa registrada.");
      }),
  }),
  defineTool({
    name: "create_income",
    description: "Registra uma receita/entrada de dinheiro do usuário.",
    schema: z.object({
      amount: z.number().positive(),
      category: z.string().optional(),
      description: z.string().optional(),
      income_date: z.string().optional(),
      source: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const categoryId = await resolveCategoryId(
          ctx.userId,
          args.category as string | undefined,
          "income"
        );
        const { data, error } = await supabase
          .from("income")
          .insert({
            user_id: ctx.userId,
            category_id: categoryId,
            amount: args.amount,
            currency: ctx.currency,
            description: args.description ?? null,
            income_date: args.income_date ?? new Date().toISOString().slice(0, 10),
            source: args.source ?? null,
          })
          .select("id, amount, description, income_date")
          .single();
        if (error) return err(error.message);
        return ok(data, "Receita registrada.");
      }),
  }),
  defineTool({
    name: "create_bill",
    description:
      "Cria uma conta a pagar (ex: aluguel, luz, internet, assinatura). Se for recorrente mensal, informe recurring_day_of_month.",
    schema: z.object({
      name: z.string().min(1).describe("Nome da conta, ex: Aluguel"),
      amount: z.number().positive(),
      category: z.string().optional(),
      due_date: z
        .string()
        .describe('Vencimento em ISO, ex: "2026-09-05"'),
      recurring_day_of_month: z
        .number()
        .int()
        .min(1)
        .max(31)
        .optional()
        .describe("Dia do mês se for conta recorrente"),
    }),
    requiresConfirmation: false,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const categoryId = await resolveCategoryId(
          ctx.userId,
          args.category as string | undefined,
          "expense"
        );

        let recurringBillId: string | null = null;
        if (args.recurring_day_of_month) {
          const { data: rec, error: recError } = await supabase
            .from("recurring_bills")
            .insert({
              user_id: ctx.userId,
              name: args.name as string,
              amount: args.amount,
              currency: ctx.currency,
              category_id: categoryId,
              frequency: "monthly",
              day_of_month: args.recurring_day_of_month,
              next_due_date: args.due_date as string,
            })
            .select("id")
            .single();
          if (recError) return err(recError.message);
          recurringBillId = rec.id;
        }

        const { data, error } = await supabase
          .from("bills")
          .insert({
            user_id: ctx.userId,
            name: args.name as string,
            amount: args.amount,
            currency: ctx.currency,
            category_id: categoryId,
            due_date: args.due_date as string,
            recurring_bill_id: recurringBillId,
          })
          .select("id, name, amount, due_date, status")
          .single();
        if (error) return err(error.message);
        return ok(data, "Conta criada.");
      }),
  }),
  defineTool({
    name: "pay_bill",
    description: "Marca uma conta como paga. Requer confirmação do usuário.",
    schema: z.object({ id: z.string().describe("ID da conta") }),
    requiresConfirmation: true,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("bills")
          .update({ status: "paid", paid_at: new Date().toISOString() })
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("id, name")
          .single();
        if (error) return err(error.message);
        if (!data) return err("Conta não encontrada.");
        return ok(data, "Conta marcada como paga.");
      }),
  }),
  defineTool({
    name: "search_expenses",
    description:
      "Busca despesas por período ou categoria. Use para 'quanto gastei em X?', 'meus gastos de agosto'.",
    schema: z.object({
      from: z.string().optional().describe("Data inicial ISO (YYYY-MM-DD)"),
      to: z.string().optional().describe("Data final ISO (YYYY-MM-DD)"),
      category: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("expenses")
          .select(
            "id, amount, currency, description, expense_date, financial_categories(name)"
          )
          .eq("user_id", ctx.userId)
          .order("expense_date", { ascending: false });
        if (args.from) query = query.gte("expense_date", args.from as string);
        if (args.to) query = query.lte("expense_date", args.to as string);
        if (args.category)
          query = query.ilike("financial_categories.name", `%${args.category}%`);
        const { data, error } = await query.limit(100);
        if (error) return err(error.message);
        const rows = data ?? [];
        const total = rows.reduce(
          (acc, r) => acc + Number((r as { amount: number }).amount),
          0
        );
        return ok(
          { expenses: rows, total },
          `${rows.length} despesa(s), total ${total.toFixed(2)} ${ctx.currency}.`
        );
      }),
  }),
  defineTool({
    name: "search_bills",
    description:
      "Consulta contas a pagar (pendentes, pagas, vencidas). Use para 'quais contas tenho?', 'o que vence esse mês?'.",
    schema: z.object({
      status: z.enum(["pending", "paid", "overdue"]).optional(),
      due_before: z.string().optional().describe("Vencimento até esta data ISO"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("bills")
          .select("id, name, amount, currency, due_date, status")
          .eq("user_id", ctx.userId)
          .order("due_date");
        if (args.status) query = query.eq("status", args.status as string);
        if (args.due_before)
          query = query.lte("due_date", args.due_before as string);
        const { data, error } = await query.limit(100);
        if (error) return err(error.message);
        const rows = data ?? [];
        const total = rows
          .filter((r) => (r as { status: string }).status !== "paid")
          .reduce((acc, r) => acc + Number((r as { amount: number }).amount), 0);
        return ok(
          { bills: rows, totalPending: total },
          `${rows.length} conta(s), ${total.toFixed(2)} ${ctx.currency} em aberto.`
        );
      }),
  }),
  defineTool({
    name: "get_financial_overview",
    description:
      "Visão geral das finanças do usuário: saldo das contas, receitas e despesas do mês atual, contas recorrentes (mensalidades fixas), contas a pagar em aberto e orçamentos. Use para responder 'posso pagar X?', 'quanto tenho?', 'posso arcar com isso?', 'meus gastos do mês'.",
    schema: z.object({}),
    execute: (ctx) =>
      runSafely(ctx, {}, async (ctx) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { from, to } = monthRangeUtc(ctx.timezone);

        const [accountsRes, incomeRes, expensesRes, billsRes, recurringRes, budgetsRes] =
          await Promise.all([
            supabase
              .from("financial_accounts")
              .select("id, name, type, balance, currency")
              .eq("user_id", ctx.userId)
              .order("created_at"),
            supabase
              .from("income")
              .select("amount, income_date, source, description")
              .eq("user_id", ctx.userId)
              .gte("income_date", from.slice(0, 10))
              .lt("income_date", to.slice(0, 10)),
            supabase
              .from("expenses")
              .select("amount, expense_date, description")
              .eq("user_id", ctx.userId)
              .gte("expense_date", from.slice(0, 10))
              .lt("expense_date", to.slice(0, 10)),
            supabase
              .from("bills")
              .select("id, name, amount, due_date, status")
              .eq("user_id", ctx.userId)
              .neq("status", "paid")
              .order("due_date"),
            supabase
              .from("recurring_bills")
              .select("id, name, amount, frequency, day_of_month")
              .eq("user_id", ctx.userId)
              .eq("active", true),
            supabase
              .from("budgets")
              .select("id, amount, category_id, period")
              .eq("user_id", ctx.userId),
          ]);

        if (accountsRes.error) return err(accountsRes.error.message);
        if (incomeRes.error) return err(incomeRes.error.message);
        if (expensesRes.error) return err(expensesRes.error.message);
        if (billsRes.error) return err(billsRes.error.message);
        if (recurringRes.error) return err(recurringRes.error.message);
        if (budgetsRes.error) return err(budgetsRes.error.message);

        const accounts = accountsRes.data ?? [];
        const totalBalance = accounts.reduce(
          (acc, a) => acc + Number((a as { balance: number }).balance),
          0
        );
        const monthIncome = (incomeRes.data ?? []).reduce(
          (acc, r) => acc + Number((r as { amount: number }).amount),
          0
        );
        const monthExpenses = (expensesRes.data ?? []).reduce(
          (acc, r) => acc + Number((r as { amount: number }).amount),
          0
        );
        const pendingBillsTotal = (billsRes.data ?? []).reduce(
          (acc, r) => acc + Number((r as { amount: number }).amount),
          0
        );
        const recurringTotal = (recurringRes.data ?? []).reduce(
          (acc, r) => acc + Number((r as { amount: number }).amount),
          0
        );

        return ok(
          {
            currency: ctx.currency,
            totalBalance,
            accounts,
            month: {
              from: from.slice(0, 10),
              to: to.slice(0, 10),
              income: monthIncome,
              expenses: monthExpenses,
              net: monthIncome - monthExpenses,
            },
            pendingBills: billsRes.data ?? [],
            pendingBillsTotal,
            recurringBills: recurringRes.data ?? [],
            recurringMonthlyTotal: recurringTotal,
            budgets: budgetsRes.data ?? [],
          },
          `Saldo total ${totalBalance.toFixed(2)} ${ctx.currency}; receitas do mês ${monthIncome.toFixed(2)}; despesas do mês ${monthExpenses.toFixed(2)}; contas recorrentes/mensalidades ${recurringTotal.toFixed(2)}; contas em aberto ${pendingBillsTotal.toFixed(2)}.`
        );
      }),
  }),
];
