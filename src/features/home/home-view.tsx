"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import {
  createHomeTask,
  toggleHomeTask,
  deleteHomeTask,
  createMaintenanceItem,
  completeMaintenance,
  deleteMaintenanceItem,
} from "@/features/home/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  HomeIcon,
  WrenchIcon,
  WalletIcon,
  Loader2Icon,
} from "lucide-react";
import type { Bill, HomeTask, MaintenanceItem } from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

const WEEKDAY_LABELS = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];

function repeatLabel(frequency: string | null, dueAt: string | null): string | null {
  if (!frequency) return null;
  if (frequency === "daily") return "Todo dia";
  if (frequency === "weekly") {
    const weekday = dueAt ? new Date(dueAt).getDay() : -1;
    if (weekday >= 0) {
      return weekday === 0 || weekday === 6
        ? `Todo ${WEEKDAY_LABELS[weekday]}`
        : `Toda ${WEEKDAY_LABELS[weekday]}`;
    }
    return "Toda semana";
  }
  if (frequency === "monthly") return "Todo mês";
  return frequency;
}

export function HomeView({
  homeTasks,
  maintenance,
  bills,
  locale,
}: {
  homeTasks: HomeTask[];
  maintenance: MaintenanceItem[];
  bills: Bill[];
  locale: SupportedLocale;
}) {
  const router = useRouter();

  const [taskDialog, setTaskDialog] = useState(false);
  const [maintDialog, setMaintDialog] = useState(false);

  const refresh = () => router.refresh();
  const toggleTask = useAction(toggleHomeTask, { onSuccess: refresh });
  const deleteTask = useAction(deleteHomeTask, { onSuccess: refresh, successMessage: "Excluída" });
  const completeMaint = useAction(completeMaintenance, { onSuccess: refresh, successMessage: "Concluído" });
  const deleteMaint = useAction(deleteMaintenanceItem, { onSuccess: refresh, successMessage: "Excluído" });

  const pendingTasks = homeTasks.filter((task) => !task.done);
  const doneTasks = homeTasks.filter((task) => task.done);
  const sortedBills = [...bills].sort((a, b) => a.due_date.localeCompare(b.due_date));

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button onClick={() => setTaskDialog(true)}>
          <PlusIcon />
          Nova tarefa
        </Button>
        <Button variant="outline" onClick={() => setMaintDialog(true)}>
          <PlusIcon />
          Manutenção
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HomeIcon className="size-4 text-primary" />
              Tarefas de casa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingTasks.length === 0 && doneTasks.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                Nenhuma tarefa doméstica. Que tal criar uma?
              </p>
            )}
            {[...pendingTasks, ...doneTasks].map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <Checkbox
                  checked={task.done}
                  onCheckedChange={() => toggleTask.run(task.id)}
                  aria-label={task.title}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-sm font-medium",
                      task.done && "text-muted-foreground line-through"
                    )}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[task.area, repeatLabel(task.frequency, task.due_at)]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                    {task.due_at ? ` · ${formatDate(new Date(task.due_at), locale)}` : ""}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => deleteTask.run(task.id)}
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
            <CardTitle className="flex items-center gap-2">
              <WalletIcon className="size-4 text-primary" />
              Contas da casa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sortedBills.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma conta pendente.</p>
            )}
            {sortedBills.slice(0, 6).map((bill) => (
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
                  {bill.amount.toFixed(2)} {bill.currency}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <WrenchIcon className="size-4 text-primary" />
            Manutenção
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {maintenance.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum item de manutenção registrado.
            </p>
          )}
          {maintenance.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {[item.category, item.next_due ? `Próximo: ${formatDate(new Date(`${item.next_due}T00:00:00`), locale)}` : item.last_done ? `Última: ${formatDate(new Date(`${item.last_done}T00:00:00`), locale)}` : ""].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => completeMaint.run(item.id)}
                disabled={Boolean(item.last_done && !item.next_due)}
              >
                <CheckIcon />
                <span className="sr-only">Concluir</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => deleteMaint.run(item.id)}
              >
                <Trash2Icon />
                <span className="sr-only">Excluir</span>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <HomeTaskDialog open={taskDialog} onOpenChange={setTaskDialog} />
      <MaintenanceDialog open={maintDialog} onOpenChange={setMaintDialog} />
    </div>
  );
}

function HomeTaskDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [area, setArea] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [repeat, setRepeat] = useState<"" | "daily" | "weekly" | "monthly">("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createHomeTask, { onSuccess: close, successMessage: "Tarefa criada" });

  const submit = () => {
    if (!title.trim()) return;
    run.run({
      title,
      area: area || null,
      due_at: dueAt || null,
      frequency: repeat || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova tarefa doméstica</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Local</Label>
              <Input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Cozinha" />
            </div>
            <div className="space-y-2">
              <Label>{t.common.date}</Label>
              <Input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Repete</Label>
            <Select value={repeat} onValueChange={(v) => setRepeat(v as typeof repeat)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Nunca</SelectItem>
                <SelectItem value="daily">Todo dia</SelectItem>
                <SelectItem value="weekly">Toda semana</SelectItem>
                <SelectItem value="monthly">Todo mês</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {repeat === "weekly" && dueAt
                ? `Repete toda ${WEEKDAY_LABELS[new Date(dueAt).getDay()]}`
                : repeat === "monthly" && dueAt
                  ? `Repete todo dia ${new Date(dueAt).getDate()} de cada mês`
                  : repeat === "weekly" || repeat === "monthly"
                    ? "Escolha uma data para definir o dia de repetição"
                    : "Ao concluir, a próxima ocorrência será criada automaticamente."}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !title.trim()}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MaintenanceDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [nextDue, setNextDue] = useState("");
  const [notes, setNotes] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createMaintenanceItem, { onSuccess: close, successMessage: "Item criado" });

  const submit = () => {
    if (!title.trim()) return;
    run.run({
      title,
      category: category || null,
      next_due: nextDue || null,
      notes: notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo item de manutenção</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Encanamento" />
            </div>
            <div className="space-y-2">
              <Label>Próximo vencimento</Label>
              <Input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t.common.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !title.trim()}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}