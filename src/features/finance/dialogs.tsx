"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { toDateInputValue } from "@/lib/date";
import { useAction } from "@/hooks/use-action";
import {
  createExpense,
  createIncome,
  createRecurringBill,
  createFinancialCategory,
  createAccount,
  updateAccount,
  deleteAccount,
} from "@/features/finance/actions";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import type { FinancialAccount, FinancialCategory } from "@/types/database";

const COLORS = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#8b5cf6",
  "#3b82f6",
];

export function TransactionDialog({
  open,
  onOpenChange,
  type,
  categories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "expense" | "income";
  categories: FinancialCategory[];
}) {
  const t = useT();
  const router = useRouter();

  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [extra, setExtra] = useState("");
  const [notes, setNotes] = useState("");

  const syncKey = open ? type : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setAmount("");
      setCategoryId("");
      setDescription("");
      setDate(toDateInputValue(new Date()));
      setExtra("");
      setNotes("");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const expenseRun = useAction(createExpense, {
    onSuccess: close,
    successMessage: "Despesa registrada",
  });
  const incomeRun = useAction(createIncome, {
    onSuccess: close,
    successMessage: "Receita registrada",
  });

  const options = categories.filter((c) => c.type === type);

  const submit = () => {
    const value = Number(amount);
    if (!value || value <= 0) return;
    const base = {
      amount: value,
      category_id: categoryId || null,
      description: description || null,
    };
    if (type === "expense") {
      expenseRun.run({
        ...base,
        expense_date: date,
        payment_method: extra || null,
        notes: notes || null,
      });
    } else {
      incomeRun.run({
        ...base,
        income_date: date,
        source: extra || null,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {type === "expense" ? t.finance.newExpense : t.finance.newIncome}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.amount}</Label>
            <Input
              autoFocus
              type="number"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label>{t.common.category}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{t.common.none}</SelectItem>
                {options.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t.common.description}</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.common.description}
            />
          </div>

          <div className="space-y-2">
            <Label>{t.common.date}</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>{type === "expense" ? t.finance.paymentMethod : t.finance.source}</Label>
            <Input value={extra} onChange={(e) => setExtra(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>{t.common.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={expenseRun.pending || incomeRun.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={
              (type === "expense" ? expenseRun.pending : incomeRun.pending) ||
              !Number(amount) ||
              Number(amount) <= 0
            }
          >
            {(type === "expense" ? expenseRun.pending : incomeRun.pending) && (
              <Loader2Icon className="animate-spin" />
            )}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BillDialog({
  open,
  onOpenChange,
  categories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: FinancialCategory[];
}) {
  const t = useT();
  const router = useRouter();

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"weekly" | "monthly" | "yearly" | "custom">("monthly");
  const [day, setDay] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createRecurringBill, {
    onSuccess: close,
    successMessage: "Conta recorrente criada",
  });

  const submit = () => {
    const value = Number(amount);
    if (!name.trim() || !value || value <= 0) return;
    run.run({
      name,
      amount: value,
      frequency,
      day_of_month: day ? Number(day) : null,
      category_id: categoryId || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.finance.recurringBills}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.name}</Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.common.name}
            />
          </div>
          <div className="space-y-2">
            <Label>{t.common.amount}</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.common.recurring}</Label>
              <Select
                value={frequency}
                onValueChange={(v) => setFrequency(v as typeof frequency)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Semanal</SelectItem>
                  <SelectItem value="monthly">Mensal</SelectItem>
                  <SelectItem value="yearly">Anual</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Dia do mês</Label>
              <Input
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="1"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t.common.category}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{t.common.none}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={run.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={run.pending || !name.trim() || !Number(amount) || Number(amount) <= 0}
          >
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();

  const [name, setName] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState(COLORS[0]);

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createFinancialCategory, {
    onSuccess: close,
    successMessage: "Categoria criada",
  });

  const submit = () => {
    if (!name.trim()) return;
    run.run({ name, type, color });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.finance.categories}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.name}</Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.common.name}
            />
          </div>
          <div className="space-y-2">
            <Label>{t.common.category}</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">{t.finance.expenses}</SelectItem>
                <SelectItem value="income">{t.finance.income}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t.common.category}</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    "size-6 rounded-full transition-transform",
                    color === c && "scale-110 ring-2 ring-ring ring-offset-2 ring-offset-background"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={run.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={run.pending || !name.trim()}
          >
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AccountDialog({
  open,
  onOpenChange,
  defaultCurrency,
  account,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCurrency: string;
  account?: FinancialAccount | null;
}) {
  const t = useT();
  const router = useRouter();

  const [name, setName] = useState("");
  const [type, setType] = useState<"checking" | "cash" | "savings" | "credit_card">("checking");
  const [currency, setCurrency] = useState("");
  const [balance, setBalance] = useState("");

  const syncKey = open ? (account?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setName(account?.name ?? "");
      setType(account?.type ?? "checking");
      setCurrency(account?.currency ?? defaultCurrency);
      setBalance(account ? String(Number(account.balance) || 0) : "");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createAccount, {
    onSuccess: close,
    successMessage: "Conta criada",
  });
  const updateRun = useAction(updateAccount, {
    onSuccess: close,
    successMessage: "Conta atualizada",
  });
  const deleteRun = useAction(deleteAccount, {
    onSuccess: close,
    successMessage: "Conta excluída",
  });

  const isEditing = Boolean(account);
  const pending = createRun.pending || updateRun.pending || deleteRun.pending;

  const submit = () => {
    if (!name.trim()) return;
    const balanceValue = Number(balance) || 0;
    if (isEditing && account) {
      updateRun.run(account.id, { name, type, currency, balance: balanceValue });
    } else {
      createRun.run({ name, type, currency, balance: balanceValue });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.finance.editAccount : t.finance.newAccount}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.name}</Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.common.name}
            />
          </div>
          <div className="space-y-2">
            <Label>{t.finance.accountType}</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="checking">Conta corrente</SelectItem>
                <SelectItem value="cash">Dinheiro</SelectItem>
                <SelectItem value="savings">Poupança</SelectItem>
                <SelectItem value="credit_card">Cartão de crédito</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.finance.currency}</Label>
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="EUR"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.finance.initialBalance}</Label>
              <Input
                type="number"
                step="0.01"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          {isEditing && account && (
            <Button
              type="button"
              variant="destructive"
              className="mr-auto"
              onClick={() => deleteRun.run(account.id)}
              disabled={pending}
            >
              {deleteRun.pending && <Loader2Icon className="animate-spin" />}
              <Trash2Icon />
              {t.common.delete}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={pending || !name.trim()}
          >
            {pending && <Loader2Icon className="animate-spin" />}
            {isEditing ? t.common.save : t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
