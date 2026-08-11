"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { toDateInputValue, toTimeInputValue, parseDateTime } from "@/lib/date";
import { useAction } from "@/hooks/use-action";
import {
  createTask,
  updateTask,
  deleteTask,
  type TaskInput,
} from "@/features/tasks/actions";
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
import { Loader2Icon, Trash2Icon, PlusIcon, XIcon } from "lucide-react";
import type { Task, TaskCategory, TaskPriority, TaskStatus } from "@/types/database";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high", "urgent"];
const STATUSES: TaskStatus[] = ["backlog", "todo", "in_progress", "done"];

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

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export function TaskDialog({
  open,
  onOpenChange,
  task,
  categories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  categories: TaskCategory[];
}) {
  const t = useT();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("18:00");
  const [estimated, setEstimated] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [categoryId, setCategoryId] = useState("");
  const [subtasks, setSubtasks] = useState<string[]>([""]);

  const syncKey = open ? (task?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setTitle(task?.title ?? "");
      setDescription(task?.description ?? "");
      setStatus(task?.status ?? "todo");
      setPriority(task?.priority ?? "medium");
      setDueDate(task?.due_at ? toDateInputValue(new Date(task.due_at)) : "");
      setDueTime(task?.due_at ? toTimeInputValue(new Date(task.due_at)) : "18:00");
      setEstimated(task?.estimated_minutes ? String(task.estimated_minutes) : "");
      setColor(task?.color ?? COLORS[0]);
      setCategoryId(task?.category_id ?? "");
      setSubtasks([""]);
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createTask, {
    onSuccess: close,
    successMessage: "Tarefa criada",
  });
  const updateRun = useAction((id: string, input: TaskInput) => updateTask(id, input), {
    onSuccess: close,
    successMessage: "Tarefa atualizada",
  });
  const deleteRun = useAction(deleteTask, {
    onSuccess: close,
    successMessage: "Tarefa excluída",
  });

  const buildInput = (): TaskInput => {
    const due = dueDate ? parseDateTime(dueDate, dueTime).toISOString() : null;
    return {
      title,
      description: description || null,
      status,
      priority,
      due_at: due,
      estimated_minutes: estimated ? Number(estimated) : null,
      color,
      category_id: categoryId || null,
      subtasks: subtasks.map((s) => ({ title: s })),
    };
  };

  const submit = () => {
    if (!title.trim()) return;
    if (task) {
      updateRun.run(task.id, buildInput());
    } else {
      createRun.run(buildInput());
    }
  };

  const pending = createRun.pending || updateRun.pending || deleteRun.pending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? t.tasks.editTask : t.tasks.newTask}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.common.title}
            />
          </div>

          <div className="space-y-2">
            <Label>{t.common.description}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.common.status}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.common.priority}</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {PRIORITY_LABELS[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.tasks.due}</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t.calendar.time}</Label>
              <Input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.tasks.estimated} ({t.tasks.minutes})</Label>
              <Input
                type="number"
                min={0}
                value={estimated}
                onChange={(e) => setEstimated(e.target.value)}
                placeholder="60"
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
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">{t.tasks.subtasks}</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSubtasks((prev) => [...prev, ""])}
              >
                <PlusIcon />
                {t.tasks.addSubtask}
              </Button>
            </div>
            <div className="space-y-2">
              {subtasks.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={s}
                    onChange={(e) =>
                      setSubtasks((prev) =>
                        prev.map((item, idx) => (idx === i ? e.target.value : item))
                      )
                    }
                    placeholder="Subtarefa"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((_, idx) => idx !== i))
                    }
                  >
                    <XIcon />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="flex items-center gap-2">
          {task && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => deleteRun.run(task.id)}
              disabled={pending}
              className="mr-auto"
            >
              <Trash2Icon />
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
          <Button type="button" onClick={submit} disabled={pending || !title.trim()}>
            {pending && <Loader2Icon className="animate-spin" />}
            {task ? t.common.save : t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "A fazer",
  in_progress: "Em andamento",
  done: "Concluído",
};
