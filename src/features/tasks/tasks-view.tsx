"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { isToday, toDateInputValue } from "@/lib/date";
import { formatDate, formatTime, formatNumber } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { moveTask, toggleTask } from "@/features/tasks/actions";
import { TaskDialog } from "@/features/tasks/task-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PlusIcon, PencilIcon } from "lucide-react";
import type {
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
} from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "A fazer",
  in_progress: "Em andamento",
  done: "Concluído",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export type TaskWithSubtasks = Task & { subtasks: TaskSubtask[] };

export function TasksView({
  tasks,
  categories,
  initialNew,
  locale,
}: {
  tasks: TaskWithSubtasks[];
  categories: TaskCategory[];
  initialNew: boolean;
  locale: SupportedLocale;
}) {
  const t = useT();
  const router = useRouter();

  const [open, setOpen] = useState(initialNew);
  const [editing, setEditing] = useState<Task | null>(null);

  const refresh = () => router.refresh();
  const toggleRun = useAction(toggleTask, { onSuccess: refresh });
  const moveRun = useAction(moveTask, { onSuccess: refresh });

  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setOpen(true);
  };

  const [now] = useState(() => Date.now());
  const sorted = [...tasks].sort((a, b) => {
    if (a.status === "done" && b.status !== "done") return 1;
    if (b.status === "done" && a.status !== "done") return -1;
    const ad = a.due_at ? new Date(a.due_at).getTime() : Infinity;
    const bd = b.due_at ? new Date(b.due_at).getTime() : Infinity;
    return ad - bd;
  });

  const boardColumns: TaskStatus[] = ["backlog", "todo", "in_progress", "done"];

  return (
    <div>
      <Tabs defaultValue="list">
        <div className="mb-4 flex items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="list">{t.tasks.list}</TabsTrigger>
            <TabsTrigger value="board">{t.tasks.board}</TabsTrigger>
          </TabsList>
          <Button onClick={openCreate}>
            <PlusIcon />
            {t.tasks.newTask}
          </Button>
        </div>
        <TabsContent value="list" className="mt-4">
          <div className="space-y-1.5">
            {sorted.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {t.tasks.empty}
              </p>
            )}
            {sorted.map((task) => {
              const cat = task.category_id ? categoryById.get(task.category_id) : undefined;
              const done = task.status === "done";
              const overdue =
                !done && task.due_at && new Date(task.due_at).getTime() < now;
              const subtaskDone = task.subtasks.filter((s) => s.done).length;
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
                >
                  <Checkbox
                    checked={done}
                    onCheckedChange={() => toggleRun.run(task.id)}
                    aria-label={task.title}
                  />
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: task.color ?? "#6366f1" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        done && "text-muted-foreground line-through"
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      {cat && (
                        <span className="flex items-center gap-1">
                          <span
                            className="size-1.5 rounded-full"
                            style={{ backgroundColor: cat.color ?? undefined }}
                          />
                          {cat.name}
                        </span>
                      )}
                      {task.priority !== "medium" && (
                        <span
                          className={cn(
                            "font-medium",
                            task.priority === "urgent" && "text-destructive",
                            task.priority === "high" && "text-amber-500"
                          )}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      )}
                      {task.due_at && (
                        <span className={cn(overdue && "font-medium text-destructive")}>
                          {overdue
                            ? `Atrasada · ${formatDate(new Date(task.due_at), locale)}`
                            : formatDate(new Date(task.due_at), locale)}
                          {!isToday(new Date(task.due_at)) && (
                            <span className="ml-1">
                              {formatTime(new Date(task.due_at), locale)}
                            </span>
                          )}
                        </span>
                      )}
                      {task.estimated_minutes && (
                        <span>
                          {formatNumber(task.estimated_minutes, locale)} min
                        </span>
                      )}
                      {task.subtasks.length > 0 && (
                        <span>
                          {subtaskDone}/{task.subtasks.length}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(task)}>
                    <PencilIcon />
                    <span className="sr-only">Editar</span>
                  </Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="board" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {boardColumns.map((col) => {
              const colTasks = tasks
                .filter((task) => task.status === col)
                .sort((a, b) => {
                  const ad = a.due_at ? new Date(a.due_at).getTime() : Infinity;
                  const bd = b.due_at ? new Date(b.due_at).getTime() : Infinity;
                  return ad - bd;
                });
              return (
                <div
                  key={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverCol(col);
                  }}
                  onDragLeave={() =>
                    setDragOverCol((prev) => (prev === col ? null : prev))
                  }
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain") || dragId;
                    if (id) moveRun.run(id, col);
                    setDragId(null);
                    setDragOverCol(null);
                  }}
                  className={cn(
                    "rounded-xl border bg-muted/30 p-2 transition-colors",
                    dragOverCol === col && "border-primary bg-primary/5"
                  )}
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {STATUS_LABELS[col]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {colTasks.length === 0 && (
                      <p className="px-1 py-3 text-center text-xs text-muted-foreground">
                        {t.tasks.empty}
                      </p>
                    )}
                    {colTasks.map((task) => {
                      const cat = task.category_id
                        ? categoryById.get(task.category_id)
                        : undefined;
                      return (
                        <button
                          key={task.id}
                          draggable
                          onClick={() => openEdit(task)}
                          onDragStart={(e) => {
                            setDragId(task.id);
                            e.dataTransfer.setData("text/plain", task.id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setDragOverCol(null);
                          }}
                          className={cn(
                            "block w-full cursor-grab rounded-lg border bg-card p-2.5 text-left transition-colors hover:bg-muted",
                            dragId === task.id && "opacity-40"
                          )}
                        >
                          <p className="text-sm font-medium">{task.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: task.color ?? "#6366f1" }}
                            />
                            {cat && <span className="text-xs text-muted-foreground">{cat.name}</span>}
                            {task.priority !== "medium" && (
                              <Badge
                                variant={
                                  task.priority === "urgent" ? "destructive" : "secondary"
                                }
                                className="text-[10px]"
                              >
                                {PRIORITY_LABELS[task.priority]}
                              </Badge>
                            )}
                            {task.due_at && (
                              <span className="text-xs text-muted-foreground">
                                {toDateInputValue(new Date(task.due_at)).slice(5)}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <TaskDialog
        open={open}
        onOpenChange={setOpen}
        task={editing}
        categories={categories}
      />
    </div>
  );
}
