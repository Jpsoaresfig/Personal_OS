import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/server";
import { getLocale } from "@/lib/i18n/server";
import { addDays, addMonths, startOfDay, startOfWeekMonday } from "@/lib/date";
import { cn } from "@/lib/utils";
import { formatCurrency, formatTime, formatDate, formatNumber, formatLongDate, plural } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CalendarIcon,
  GraduationCapIcon,
  HomeIcon,
  ListTodoIcon,
  PlaneIcon,
  SparklesIcon,
  WalletIcon,
  ArrowRightIcon,
} from "lucide-react";
import type {
  Event,
  Task,
  Expense,
  Income,
  Assignment,
  Exam,
  Trip,
} from "@/types/database";

export const metadata: Metadata = { title: "Início" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const dict = await getDictionary();
  const locale = await getLocale();

  const supabase = await createClient();
  let firstName = "";
  let eventsToday: Event[] = [];
  let eventsUpcoming: Event[] = [];
  let tasksOverdue: Task[] = [];
  let tasksDueToday: Task[] = [];
  let tasksDoneToday = 0;
  let expenses: Expense[] = [];
  let income: Income[] = [];
  let assignmentsPending: Assignment[] = [];
  let nextExam: Exam | null = null;
  let studyMinutes = 0;
  let nextTrip: Trip | null = null;
  let homeTasksPending = 0;
  let currency = "EUR";

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayKey = todayStart.toISOString().slice(0, 10);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = addMonths(monthStart, 1);
  const monthKey = todayKey.slice(0, 7);
  const nextMonthKey = `${nextMonthStart.getFullYear()}-${String(nextMonthStart.getMonth() + 1).padStart(2, "0")}`;
  const weekStartKey = startOfWeekMonday(now).toISOString().slice(0, 10);

  if (supabase && user) {
    const [
      profileRes,
      eventsTodayRes,
      eventsUpcomingRes,
      overdueRes,
      dueTodayRes,
      doneTodayRes,
      expensesRes,
      incomeRes,
      assignmentsRes,
      nextExamRes,
      studyRes,
      nextTripRes,
      homeRes,
      prefsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("first_name").eq("id", user.id).maybeSingle(),
      supabase
        .from("events")
        .select("*")
        .eq("user_id", user.id)
        .gte("start_at", todayStart.toISOString())
        .lt("start_at", addDays(todayStart, 1).toISOString())
        .order("start_at"),
      supabase
        .from("events")
        .select("*")
        .eq("user_id", user.id)
        .gte("start_at", addDays(todayStart, 1).toISOString())
        .lt("start_at", addDays(todayStart, 7).toISOString())
        .order("start_at"),
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["backlog", "todo", "in_progress"])
        .lt("due_at", now.toISOString())
        .order("due_at"),
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["backlog", "todo", "in_progress"])
        .gte("due_at", todayStart.toISOString())
        .lt("due_at", addDays(todayStart, 1).toISOString())
        .order("due_at"),
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "done")
        .gte("completed_at", todayStart.toISOString()),
      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .gte("expense_date", `${monthKey}-01`)
        .lt("expense_date", `${nextMonthKey}-01`),
      supabase
        .from("income")
        .select("*")
        .eq("user_id", user.id)
        .gte("income_date", `${monthKey}-01`)
        .lt("income_date", `${nextMonthKey}-01`),
      supabase
        .from("assignments")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["pending", "in_progress"])
        .order("due_at"),
      supabase
        .from("exams")
        .select("*")
        .eq("user_id", user.id)
        .gte("exam_date", todayKey)
        .order("exam_date")
        .limit(1)
        .maybeSingle(),
      supabase
        .from("study_sessions")
        .select("duration_minutes")
        .eq("user_id", user.id)
        .gte("studied_at", weekStartKey),
      supabase
        .from("trips")
        .select("*")
        .eq("user_id", user.id)
        .gte("end_date", todayKey)
        .order("start_date")
        .limit(1)
        .maybeSingle(),
      supabase
        .from("home_tasks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("done", false),
      supabase
        .from("user_preferences")
        .select("currency")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    firstName = profileRes.data?.first_name ?? "";
    eventsToday = (eventsTodayRes.data ?? []) as Event[];
    eventsUpcoming = (eventsUpcomingRes.data ?? []) as Event[];
    tasksOverdue = (overdueRes.data ?? []) as Task[];
    tasksDueToday = (dueTodayRes.data ?? []) as Task[];
    tasksDoneToday = doneTodayRes.count ?? 0;
    expenses = (expensesRes.data ?? []) as Expense[];
    income = (incomeRes.data ?? []) as Income[];
    assignmentsPending = (assignmentsRes.data ?? []) as Assignment[];
    nextExam = (nextExamRes.data as Exam | null) ?? null;
    studyMinutes = (studyRes.data ?? []).reduce((s, r) => s + Number(r.duration_minutes), 0);
    nextTrip = (nextTripRes.data as Trip | null) ?? null;
    homeTasksPending = homeRes.count ?? 0;
    currency = prefsRes.data?.currency ?? "EUR";
  }

  const hour = now.getHours();
  const greeting =
    hour < 12
      ? dict.dashboard.greetingMorning
      : hour < 18
        ? dict.dashboard.greetingAfternoon
        : dict.dashboard.greetingEvening;

  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalReceived = income.reduce((s, i) => s + Number(i.amount), 0);
  const netBalance = totalReceived - totalSpent;
  const pendingTaskCount = tasksOverdue.length + tasksDueToday.length;
  const todayEvents = [...eventsToday];

  const heroDate = formatLongDate(now, locale);
  const summaryParts: string[] = [];
  if (pendingTaskCount > 0) {
    summaryParts.push(
      `${pendingTaskCount} ${plural(pendingTaskCount, "tarefa pendente", "tarefas pendentes", locale)}`
    );
  }
  if (todayEvents.length > 0) {
    summaryParts.push(
      `${todayEvents.length} ${plural(todayEvents.length, "compromisso", "compromissos", locale)}`
    );
  }
  const heroSummary =
    summaryParts.length > 0
      ? `${summaryParts.join(" · ")} ${dict.dashboard.todayLabel.toLowerCase()}`
      : dict.dashboard.emptyAgenda;

  const tripDays = nextTrip
    ? Math.max(
        1,
        Math.round(
          (new Date(nextTrip.end_date + "T00:00:00").getTime() -
            new Date(nextTrip.start_date + "T00:00:00").getTime()) /
            (1000 * 60 * 60 * 24)
        ) + 1
      )
    : 0;

  const taskStatusLabel = (status: Task["status"]) =>
    status === "backlog"
      ? dict.tasks.statusBacklog
      : status === "todo"
        ? dict.tasks.statusTodo
        : status === "in_progress"
          ? dict.tasks.statusInProgress
          : status === "done"
            ? dict.tasks.statusDone
            : status;

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-2xl border bg-card">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="brand-gradient absolute -right-20 -top-28 size-72 rounded-full opacity-15 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-primary/10 blur-3xl" />
        </div>
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <CalendarIcon className="size-3.5" />
              {heroDate}
            </p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              {greeting}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{heroSummary}</p>
          </div>
          <Link
            href="/ai"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 self-stretch rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-transform hover:scale-[1.02] sm:h-9 sm:w-auto sm:self-auto"
          >
            <SparklesIcon className="size-4" />
            {dict.dashboard.askAi}
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={WalletIcon}
          label={`${dict.dashboard.netBalance} · ${dict.finance.monthLabel}`}
          value={formatCurrency(netBalance, currency, locale)}
          tone={netBalance >= 0 ? "emerald" : "rose"}
        />
        <StatCard
          icon={WalletIcon}
          label={dict.dashboard.moneySpent}
          value={formatCurrency(totalSpent, currency, locale)}
          tone="rose"
        />
        <StatCard
          icon={ListTodoIcon}
          label={dict.dashboard.highPriorityTasks}
          value={String(pendingTaskCount)}
          tone="sky"
        />
        <StatCard
          icon={GraduationCapIcon}
          label={dict.dashboard.hoursStudiedWeek}
          value={`${formatNumber(Math.round(studyMinutes / 60), locale)}h`}
          tone="violet"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="size-4 text-primary" />
              {dict.dashboard.todayCardTitle}
            </CardTitle>
            <CardDescription>{dict.dashboard.upcomingEvents}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {todayEvents.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {dict.dashboard.emptyAgenda}
              </p>
            )}
            {todayEvents.slice(0, 5).map((event) => (
              <div
                key={event.id}
                className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-accent"
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: event.color ?? "#6366f1" }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{event.title}</p>
                  {event.location && (
                    <p className="truncate text-xs text-muted-foreground">
                      {event.location}
                    </p>
                  )}
                </div>
                {!event.all_day && (
                  <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {formatTime(new Date(event.start_at), locale)}
                  </span>
                )}
              </div>
            ))}
            <Link
              href="/calendar"
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {dict.dashboard.seeFullSchedule}
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListTodoIcon className="size-4 text-primary" />
              {dict.dashboard.tasksCardTitle}
            </CardTitle>
            <CardDescription>{dict.dashboard.highPriorityTasks}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {[...tasksOverdue, ...tasksDueToday].slice(0, 6).map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-accent"
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: task.color ?? "#6366f1" }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{task.title}</p>
                  {task.due_at && (
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDateTimeLabel(new Date(task.due_at), locale)}
                    </p>
                  )}
                </div>
                <Badge
                  variant={
                    task.due_at && new Date(task.due_at).getTime() < now.getTime()
                      ? "destructive"
                      : task.status === "in_progress"
                        ? "default"
                        : "secondary"
                  }
                >
                  {taskStatusLabel(task.status)}
                </Badge>
              </div>
            ))}
            {pendingTaskCount === 0 && (
              <p className="text-sm text-muted-foreground">
                {dict.tasks.empty}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <ModuleTile
          icon={WalletIcon}
          title={dict.dashboard.financeCardTitle}
          to="/finance"
        >
          <SummaryRow
            label={dict.dashboard.moneySpent}
            value={formatCurrency(totalSpent, currency, locale)}
          />
          <SummaryRow
            label={dict.dashboard.moneyReceived}
            value={formatCurrency(totalReceived, currency, locale)}
          />
          <SummaryRow
            label={dict.dashboard.netBalance}
            value={formatCurrency(netBalance, currency, locale)}
            strong
          />
        </ModuleTile>

        <ModuleTile
          icon={GraduationCapIcon}
          title={dict.dashboard.academicCardTitle}
          to="/studies"
        >
          <SummaryRow
            label={dict.dashboard.pendingAssignments}
            value={String(assignmentsPending.length)}
          />
          {nextExam && (
            <SummaryRow
              label={dict.dashboard.upcomingExam}
              value={formatDate(new Date(nextExam.exam_date + "T00:00:00"), locale)}
            />
          )}
          <SummaryRow
            label={dict.dashboard.hoursStudiedWeek}
            value={`${formatNumber(Math.round(studyMinutes / 60), locale)}h`}
          />
        </ModuleTile>

        <ModuleTile
          icon={PlaneIcon}
          title={dict.dashboard.tripsCardTitle}
          to="/trips"
        >
          {nextTrip ? (
            <>
              <p className="truncate font-semibold text-foreground">
                {nextTrip.destination}
              </p>
              <SummaryRow
                label={dict.dashboard.nextTrip}
                value={`${formatDate(new Date(nextTrip.start_date + "T00:00:00"), locale)}${nextTrip.departure_time ? ` · ${nextTrip.departure_time.slice(0, 5)}` : ""} – ${formatDate(new Date(nextTrip.end_date + "T00:00:00"), locale)}${nextTrip.return_time ? ` · ${nextTrip.return_time.slice(0, 5)}` : ""}`}
              />
              <SummaryRow
                label={dict.dashboard.totalDays}
                value={String(tripDays)}
              />
            </>
          ) : (
            <p className="truncate text-muted-foreground">
              {dict.dashboard.noUpcomingTrips}
            </p>
          )}
        </ModuleTile>

        <ModuleTile
          icon={HomeIcon}
          title={dict.dashboard.homeCardTitle}
          to="/home"
        >
          <SummaryRow
            label={dict.home.tasks}
            value={`${homeTasksPending} ${plural(homeTasksPending, "pendente", "pendentes", locale)}`}
          />
          <SummaryRow
            label={dict.dashboard.upcomingEvents}
            value={String(eventsUpcoming.length)}
          />
        </ModuleTile>

        <ModuleTile
          icon={ListTodoIcon}
          title={dict.dashboard.tasksCardTitle}
          to="/tasks"
        >
          <SummaryRow
            label={dict.dashboard.overdueTasks}
            value={String(tasksOverdue.length)}
          />
          <SummaryRow
            label={dict.dashboard.completedTasks}
            value={String(tasksDoneToday)}
          />
        </ModuleTile>

        <ModuleTile
          icon={SparklesIcon}
          title={dict.dashboard.aiCardTitle}
          to="/ai"
        >
          <p className="truncate text-muted-foreground">
            {dict.dashboard.aiCardPlaceholder}
          </p>
        </ModuleTile>
      </div>
    </div>
  );
}

const STAT_TONES = {
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
} as const;

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: keyof typeof STAT_TONES;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          STAT_TONES[tone]
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="truncate font-heading text-lg font-semibold tracking-tight tabular-nums">
          {value}
        </p>
      </div>
    </div>
  );
}

function ModuleTile({
  icon: Icon,
  title,
  to,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  to: Route;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={to}
      className="group flex flex-col gap-2.5 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/30 hover:bg-accent"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          {title}
        </span>
        <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </div>
      <div className="space-y-1.5 text-xs">{children}</div>
    </Link>
  );
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="truncate text-muted-foreground">{label}</span>
      <span
        className={cn(
          "shrink-0 tabular-nums",
          strong ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
        )}
      >
        {value}
      </span>
    </div>
  );
}

function formatDateTimeLabel(date: Date, locale: Parameters<typeof formatDate>[1]) {
  const day = formatDate(date, locale, { day: "numeric", month: "short" });
  const time = formatTime(date, locale);
  return `${day} · ${time}`;
}
