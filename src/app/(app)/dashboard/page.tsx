import type { Metadata } from "next";
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/server";
import { getLocale } from "@/lib/i18n/server";
import { addDays, addMonths, startOfDay, startOfWeekMonday } from "@/lib/date";
import { formatCurrency, formatTime, formatDate, formatNumber, plural } from "@/lib/format";
import { PageHeader } from "@/features/shell/page-header";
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

  return (
    <div>
      <PageHeader
        title={
          firstName
            ? `${greeting}, ${firstName}`
            : dict.brand.name
        }
        description={dict.dashboard.aiSummary}
      >
        <Link
          href="/ai"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80"
        >
          <SparklesIcon className="size-4" />
          {dict.dashboard.askAi}
          <ArrowRightIcon className="size-4" />
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={WalletIcon}
          label={`${dict.dashboard.netBalance} · ${dict.finance.monthLabel}`}
          value={formatCurrency(netBalance, currency, locale)}
          tone={netBalance >= 0 ? "positive" : "negative"}
        />
        <StatCard
          icon={WalletIcon}
          label={dict.dashboard.moneySpent}
          value={formatCurrency(totalSpent, currency, locale)}
          tone="neutral"
        />
        <StatCard
          icon={ListTodoIcon}
          label={dict.dashboard.highPriorityTasks}
          value={String(pendingTaskCount)}
          tone="neutral"
        />
        <StatCard
          icon={GraduationCapIcon}
          label={dict.dashboard.hoursStudiedWeek}
          value={`${formatNumber(Math.round(studyMinutes / 60), locale)}h`}
          tone="neutral"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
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
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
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
                  <span className="text-xs text-muted-foreground">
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
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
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
                <Badge variant={task.status === "in_progress" ? "default" : "secondary"}>
                  {task.status}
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

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          icon={WalletIcon}
          title={dict.dashboard.financeCardTitle}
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
          <Link
            href="/finance"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.common.viewAll}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>

        <DashboardCard
          icon={GraduationCapIcon}
          title={dict.dashboard.academicCardTitle}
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
          <Link
            href="/studies"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.common.viewAll}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>

        <DashboardCard
          icon={PlaneIcon}
          title={dict.dashboard.tripsCardTitle}
        >
          {nextTrip ? (
            <>
              <p className="text-base font-semibold">{nextTrip.destination}</p>
              <SummaryRow
                label={dict.dashboard.nextTrip}
                value={`${formatDate(new Date(nextTrip.start_date + "T00:00:00"), locale)} – ${formatDate(new Date(nextTrip.end_date + "T00:00:00"), locale)}`}
              />
              <SummaryRow
                label={dict.dashboard.totalDays}
                value={String(
                  Math.max(
                    1,
                    Math.round(
                      (new Date(nextTrip.end_date + "T00:00:00").getTime() -
                        new Date(nextTrip.start_date + "T00:00:00").getTime()) /
                        (1000 * 60 * 60 * 24)
                    ) + 1
                  )
                )}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {dict.dashboard.noUpcomingTrips}
            </p>
          )}
          <Link
            href="/trips"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.common.viewAll}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard icon={HomeIcon} title={dict.dashboard.homeCardTitle}>
          <SummaryRow
            label={dict.home.tasks}
            value={`${homeTasksPending} ${plural(homeTasksPending, "pendente", "pendentes", locale)}`}
          />
          <SummaryRow
            label={dict.dashboard.upcomingEvents}
            value={`${eventsUpcoming.length} ${plural(eventsUpcoming.length, dict.calendar.newEvent, "eventos", locale)}`}
          />
          <Link
            href="/home"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.common.viewAll}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>

        <DashboardCard
          icon={ListTodoIcon}
          title={dict.dashboard.tasksCardTitle}
        >
          <SummaryRow
            label={dict.dashboard.overdueTasks}
            value={String(tasksOverdue.length)}
          />
          <SummaryRow
            label={dict.dashboard.completedTasks}
            value={String(tasksDoneToday)}
          />
          <Link
            href="/tasks"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.common.viewAll}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>

        <DashboardCard icon={SparklesIcon} title={dict.dashboard.aiCardTitle}>
          <p className="text-sm text-muted-foreground">
            {dict.dashboard.aiCardPlaceholder}
          </p>
          <Link
            href="/ai"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {dict.nav.ai}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </DashboardCard>
      </div>
    </div>
  );
}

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
          <p className="font-heading text-xl font-semibold tracking-tight">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">{children}</CardContent>
    </Card>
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
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={
          strong
            ? "font-heading text-sm font-semibold tracking-tight"
            : "text-sm font-medium tabular-nums"
        }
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
