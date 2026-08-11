import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { TasksView, type TaskWithSubtasks } from "@/features/tasks/tasks-view";
import type { Task, TaskCategory, TaskSubtask } from "@/types/database";

export const metadata: Metadata = { title: "Tarefas" };

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { new: isNew } = await searchParams;
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let tasks: TaskWithSubtasks[] = [];
  let categories: TaskCategory[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const [tasksRes, categoriesRes] = await Promise.all([
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("task_categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name"),
    ]);

    const rawTasks = (tasksRes.data ?? []) as Task[];
    categories = (categoriesRes.data ?? []) as TaskCategory[];

    let subtasks: TaskSubtask[] = [];
    if (rawTasks.length > 0) {
      const { data } = await supabase
        .from("task_subtasks")
        .select("*")
        .in(
          "task_id",
          rawTasks.map((t) => t.id)
        )
        .order("position");
      subtasks = (data ?? []) as TaskSubtask[];
    }

    tasks = rawTasks.map((task) => ({
      ...task,
      subtasks: subtasks.filter((s) => s.task_id === task.id),
    }));
  }

  return (
    <div>
      <PageHeader title={dict.nav.tasks} />
      <TasksView
        tasks={tasks}
        categories={categories}
        initialNew={isNew === "1"}
        locale={locale}
      />
    </div>
  );
}
