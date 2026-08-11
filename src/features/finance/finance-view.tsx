"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, formatMonthShort } from "@/lib/format";
import { monthKey } from "@/lib/date";
import { useAction } from "@/hooks/use-action";
import {
  deleteExpense,
  deleteIncome,
  deleteBill,
  markBillPaid,
  deleteRecurringBill,
  deleteAccount,
} from "@/features/finance/actions";
import {
  TransactionDialog,
  BillDialog,
  CategoryDialog,
  AccountDialog,
} from "@/features/finance/dialogs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PlusIcon,
  Trash2Icon,
  CheckIcon,
  WalletIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  PercentIcon,
  PencilIcon,
} from "lucide-react";
import type {
  Bill,
  Expense,
  FinancialAccount,
  FinancialCategory,
  Income,
  RecurringBill,
} from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  checking: "Conta corrente",
  cash: "Dinheiro",
  savings: "Poupança",
  credit_card: "Cartão de crédito",
};

export function FinanceView({
  accounts,
  expenses,
  income,
  categories,
  bills,
  recurringBills,
  initialExpense,
  currency,
  locale,
}: {
  accounts: FinancialAccount[];
  expenses: Expense[];
  income: Income[];
  categories: FinancialCategory[];
  bills: Bill[];
  recurringBills: RecurringBill[];
  initialExpense: boolean;
  currency: string;
  locale: SupportedLocale;
}) {
  const t = useT();
  const router = useRouter();

  const [txDialog, setTxDialog] = useState<null | "expense" | "income">(
    initialExpense ? "expense" : null
  );
  const [billDialog, setBillDialog] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [accountDialog, setAccountDialog] = useState<{
    open: boolean;
    account: FinancialAccount | null;
  }>({ open: false, account: null });
  const [monthFilter, setMonthFilter] = useState(monthKey(new Date()));

  const refresh = () => router.refresh();
  const expenseDelete = useAction(deleteExpense, { onSuccess: refresh, successMessage: "Excluída" });
  const incomeDelete = useAction(deleteIncome, { onSuccess: refresh, successMessage: "Excluída" });
  const billDelete = useAction(deleteBill, { onSuccess: refresh, successMessage: "Excluída" });
  const billPay = useAction(markBillPaid, { onSuccess: refresh, successMessage: "Conta paga" });
  const recurringDelete = useAction(deleteRecurringBill, { onSuccess: refresh, successMessage: "Excluída" });
  const accountDelete = useAction(deleteAccount, { onSuccess: refresh, successMessage: "Conta excluída" });

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const thisMonth = monthKey(new Date());
  const monthSpent = expenses
    .filter((e) => (e.expense_date ?? "").slice(0, 7) === thisMonth)
    .reduce((s, e) => s + Number(e.amount), 0);
  const monthReceived = income
    .filter((i) => (i.income_date ?? "").slice(0, 7) === thisMonth)
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);

  const trend = useMemo(() => {
    const months: { key: string; label: string; spent: number; received: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(d);
      months.push({
        key,
        label: formatMonthShort(d, locale).slice(0, 3),
        spent: expenses
          .filter((e) => (e.expense_date ?? "").slice(0, 7) === key)
          .reduce((s, e) => s + Number(e.amount), 0),
        received: income
          .filter((i) => (i.income_date ?? "").slice(0, 7) === key)
          .reduce((s, i) => s + Number(i.amount), 0),
      });
    }
    return months;
  }, [expenses, income, locale]);

  const maxTrend = Math.max(1, ...trend.map((m) => Math.max(m.spent, m.received)));

  const byCategory = useMemo(() => {
    return categories
      .filter((c) => c.type === "expense")
      .map((c) => {
        const spent = expenses
          .filter(
            (e) =>
              e.category_id === c.id &&
              (e.expense_date ?? "").slice(0, 7) === thisMonth
          )
          .reduce((s, e) => s + Number(e.amount), 0);
        return { ...c, spent };
      })
      .filter((c) => c.spent > 0)
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 6);
  }, [categories, expenses, thisMonth]);

  const byMonth = monthFilter;
  const filteredTx = [
    ...expenses
      .filter((e) => (e.expense_date ?? "").slice(0, 7) === byMonth)
      .map((e) => ({
        id: `e-${e.id}`,
        kind: "expense" as const,
        originalId: e.id,
        amount: Number(e.amount),
        date: e.expense_date,
        description: e.description ?? "",
        category_id: e.category_id,
      })),
    ...income
      .filter((i) => (i.income_date ?? "").slice(0, 7) === byMonth)
      .map((i) => ({
        id: `i-${i.id}`,
        kind: "income" as const,
        originalId: i.id,
        amount: Number(i.amount),
        date: i.income_date,
        description: i.description ?? "",
        category_id: i.category_id,
      })),
  ].sort((a, b) => (b.date < a.date ? -1 : b.date > a.date ? 1 : 0));

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    expenses.forEach((e) => keys.add((e.expense_date ?? "").slice(0, 7)));
    income.forEach((i) => keys.add((i.income_date ?? "").slice(0, 7)));
    return [...keys].sort().reverse();
  }, [expenses, income]);

  const nextBills = bills
    .filter((b) => b.status !== "paid")
    .sort((a, b) => (a.due_date < b.due_date ? -1 : 1))
    .slice(0, 6);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => setTxDialog("expense")}>
          <PlusIcon />
          {t.finance.newExpense}
        </Button>
        <Button variant="outline" onClick={() => setTxDialog("income")}>
          <PlusIcon />
          {t.finance.newIncome}
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setBillDialog(true)}>
            <PlusIcon />
            {t.finance.recurringBills}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAccountDialog({ open: true, account: null })}>
            <PlusIcon />
            {t.finance.accounts}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCategoryDialog(true)}>
            <PlusIcon />
            {t.finance.categories}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Visão geral</TabsTrigger>
          <TabsTrigger value="accounts">{t.finance.accounts}</TabsTrigger>
          <TabsTrigger value="transactions">{t.finance.expenses}</TabsTrigger>
          <TabsTrigger value="bills">{t.finance.bills}</TabsTrigger>
          <TabsTrigger value="categories">{t.finance.categories}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={WalletIcon}
              label={t.finance.balance}
              value={formatCurrency(totalBalance, currency, locale)}
              tone={totalBalance >= 0 ? "positive" : "negative"}
            />
            <StatCard
              icon={TrendingDownIcon}
              label={`${t.finance.totalSpent} · ${t.finance.monthLabel}`}
              value={formatCurrency(monthSpent, currency, locale)}
              tone="negative"
            />
            <StatCard
              icon={TrendingUpIcon}
              label={`${t.finance.totalReceived} · ${t.finance.monthLabel}`}
              value={formatCurrency(monthReceived, currency, locale)}
              tone="positive"
            />
            <StatCard
              icon={PercentIcon}
              label={t.finance.net}
              value={formatCurrency(monthReceived - monthSpent, currency, locale)}
              tone={monthReceived - monthSpent >= 0 ? "positive" : "negative"}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t.finance.spendingByCategory}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {byCategory.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    {t.finance.noTransactions}
                  </p>
                )}
                {byCategory.map((c) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: c.color ?? undefined }}
                        />
                        {c.name}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatCurrency(c.spent, currency, locale)}
                      </span>
                    </div>
                    <Progress value={monthSpent ? (c.spent / monthSpent) * 100 : 0}>
                      <span className="sr-only">{c.name}</span>
                    </Progress>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.finance.monthlyTrend}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex h-32 items-end gap-2">
                  {trend.map((m) => (
                    <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex w-full flex-1 items-end justify-center gap-0.5">
                        <div
                          className="w-2.5 rounded-t bg-destructive/70"
                          style={{ height: `${(m.spent / maxTrend) * 100}%` }}
                          title={formatCurrency(m.spent, currency, locale)}
                        />
                        <div
                          className="w-2.5 rounded-t bg-emerald-500/70"
                          style={{ height: `${(m.received / maxTrend) * 100}%` }}
                          title={formatCurrency(m.received, currency, locale)}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {m.label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-destructive/70" />
                    {t.finance.expenses}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-500/70" />
                    {t.finance.income}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>{t.finance.nextBills}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {nextBills.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.finance.noTransactions}</p>
              )}
              {nextBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{bill.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(new Date(`${bill.due_date}T00:00:00`), locale)}
                    </p>
                  </div>
                  <Badge variant={bill.status === "overdue" ? "destructive" : "secondary"}>
                    {bill.status === "overdue" ? "Atrasada" : "Pendente"}
                  </Badge>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatCurrency(Number(bill.amount), currency, locale)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => billPay.run(bill.id)}
                  >
                    <CheckIcon />
                    <span className="sr-only">{t.finance.markAsPaid}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => billDelete.run(bill.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts">
          <div className="space-y-1.5">
            {accounts.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {t.finance.noAccounts}
              </p>
            )}
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{account.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {ACCOUNT_TYPE_LABELS[account.type] ?? account.type} · {account.currency}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {formatCurrency(Number(account.balance), account.currency, locale)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setAccountDialog({ open: true, account })}
                >
                  <PencilIcon />
                  <span className="sr-only">{t.common.edit}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => accountDelete.run(account.id)}
                >
                  <Trash2Icon />
                  <span className="sr-only">{t.common.delete}</span>
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="transactions">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {t.finance.incomeVsExpenses}
            </p>
            {monthOptions.length > 0 && (
              <Select value={monthFilter} onValueChange={setMonthFilter}>
                <SelectTrigger size="sm" className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-1.5">
            {filteredTx.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {t.finance.noTransactions}
              </p>
            )}
            {filteredTx.map((tx) => {
              const cat = tx.category_id
                ? categoryById.get(tx.category_id)
                : undefined;
              const isExpense = tx.kind === "expense";
              return (
                <div
                  key={tx.id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cat?.color ?? (isExpense ? "#ef4444" : "#22c55e") }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {tx.description || (cat?.name ?? (isExpense ? "Despesa" : "Receita"))}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {cat?.name}
                      {cat ? " · " : ""}
                      {formatDate(new Date(`${tx.date}T00:00:00`), locale)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      isExpense ? "text-destructive" : "text-emerald-500"
                    )}
                  >
                    {isExpense ? "-" : "+"}
                    {formatCurrency(tx.amount, currency, locale)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      (isExpense ? expenseDelete : incomeDelete).run(tx.originalId)
                    }
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir</span>
                  </Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="bills">
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{t.finance.recurringBills}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {recurringBills.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.finance.noTransactions}</p>
              )}
              {recurringBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{bill.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {FREQUENCY_LABELS[bill.frequency] ?? bill.frequency}
                      {bill.day_of_month ? ` · dia ${bill.day_of_month}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatCurrency(Number(bill.amount), currency, locale)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => recurringDelete.run(bill.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.finance.bills}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {bills.filter((b) => b.status !== "paid").length === 0 && (
                <p className="text-sm text-muted-foreground">{t.finance.noTransactions}</p>
              )}
              {bills
                .filter((b) => b.status !== "paid")
                .sort((a, b) => (a.due_date < b.due_date ? -1 : 1))
                .map((bill) => (
                  <div
                    key={bill.id}
                    className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{bill.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(new Date(`${bill.due_date}T00:00:00`), locale)}
                      </p>
                    </div>
                    <Badge variant={bill.status === "overdue" ? "destructive" : "secondary"}>
                      {bill.status === "overdue" ? "Atrasada" : "Pendente"}
                    </Badge>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(Number(bill.amount), currency, locale)}
                    </span>
                    <Button variant="ghost" size="icon-sm" onClick={() => billPay.run(bill.id)}>
                      <CheckIcon />
                      <span className="sr-only">{t.finance.markAsPaid}</span>
                    </Button>
                  </div>
                ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories">
          <div className="grid gap-4 sm:grid-cols-2">
            <CategoryList
              title={t.finance.expenses}
              items={categories.filter((c) => c.type === "expense")}
            />
            <CategoryList
              title={t.finance.income}
              items={categories.filter((c) => c.type === "income")}
            />
          </div>
        </TabsContent>
      </Tabs>

      <TransactionDialog
        open={txDialog === "expense" || txDialog === "income"}
        onOpenChange={(open) => !open && setTxDialog(null)}
        type={txDialog ?? "expense"}
        categories={categories}
      />
      <BillDialog open={billDialog} onOpenChange={setBillDialog} categories={categories} />
      <CategoryDialog open={categoryDialog} onOpenChange={setCategoryDialog} />
      <AccountDialog
        open={accountDialog.open}
        onOpenChange={(open) => !open && setAccountDialog({ open: false, account: null })}
        defaultCurrency={currency}
        account={accountDialog.account}
      />
    </div>
  );
}

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: "Semanal",
  monthly: "Mensal",
  yearly: "Anual",
  custom: "Personalizado",
};

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: "positive" | "negative" | "neutral";
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3">
        <span
          className={
            tone === "positive"
              ? "flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500"
              : tone === "negative"
                ? "flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                : "flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
          }
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className="font-heading text-xl font-semibold tracking-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryList({
  title,
  items,
}: {
  title: string;
  items: FinancialCategory[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {items.map((c) => (
          <div key={c.id} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: c.color ?? undefined }}
            />
            <span className="flex-1">{c.name}</span>
            {c.is_default && <Badge variant="secondary">padrão</Badge>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
