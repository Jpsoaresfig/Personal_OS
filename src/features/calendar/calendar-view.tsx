"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import {
  addMonths,
  getMonthGrid,
  isSameDay,
  isToday,
  monthKey,
  toDateInputValue,
} from "@/lib/date";
import {
  formatMonthYear,
  formatTime,
  formatDate,
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EventDialog } from "@/features/calendar/event-dialog";
import { markEventDone } from "@/features/calendar/actions";
import { useAction } from "@/hooks/use-action";
import {
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  PlusIcon,
  PencilIcon,
} from "lucide-react";
import type { Event } from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function CalendarView({
  month,
  monthParam,
  selectedDay,
  events,
  initialNew,
  locale,
}: {
  month: Date;
  monthParam: string;
  selectedDay: string;
  events: Event[];
  initialNew: boolean;
  locale: SupportedLocale;
}) {
  const t = useT();
  const router = useRouter();
  const [editing, setEditing] = useState<Event | null>(null);
  const [createDay, setCreateDay] = useState<string | null>(
    initialNew ? selectedDay : null
  );
  const [dialogOpen, setDialogOpen] = useState(initialNew);

  const toggleDoneRun = useAction(markEventDone, {
    onSuccess: () => router.refresh(),
  });

  const grid = getMonthGrid(month);
  const prevParam = monthKey(addMonths(month, -1));
  const nextParam = monthKey(addMonths(month, 1));

  const dayEvents = events.filter(
    (e) => toDateInputValue(new Date(e.start_at)) === selectedDay
  );

  const openCreate = (day: string) => {
    setEditing(null);
    setCreateDay(day);
    setDialogOpen(true);
  };

  const openEdit = (event: Event) => {
    setEditing(event);
    setCreateDay(toDateInputValue(new Date(event.start_at)));
    setDialogOpen(true);
  };

  const monthLabel = formatMonthYear(month, locale);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {monthLabel}
        </h2>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => openCreate(selectedDay)}
          >
            <PlusIcon />
            {t.calendar.newEvent}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            render={
              <Link
                href={`/calendar?m=${prevParam}&d=${selectedDay}`}
                aria-label="Mês anterior"
              />
            }
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            render={
              <Link
                href={`/calendar?m=${nextParam}&d=${selectedDay}`}
                aria-label="Próximo mês"
              />
            }
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 text-center text-xs font-medium text-muted-foreground"
          >
            {wd}
          </div>
        ))}
        {grid.map((day) => {
          const key = toDateInputValue(day);
          const inMonth = day.getMonth() === month.getMonth();
          const dayEventsCount = events.filter(
            (e) => toDateInputValue(new Date(e.start_at)) === key
          );
          return (
            <Link
              key={key}
              href={`/calendar?m=${monthParam}&d=${key}`}
              className={cn(
                "flex min-h-12 flex-col items-stretch gap-1 rounded-lg border px-1.5 py-1 transition-colors hover:bg-muted",
                isSameDay(day, new Date(`${selectedDay}T00:00:00`))
                  ? "border-primary bg-primary/5"
                  : "border-border/60 bg-card",
                !inMonth && "opacity-40"
              )}
            >
              <span
                className={cn(
                  "text-xs font-medium",
                  isToday(day) && "text-primary"
                )}
              >
                {day.getDate()}
              </span>
              <span className="flex flex-wrap gap-0.5">
                {dayEventsCount.slice(0, 3).map((e) => (
                  <span
                    key={e.id}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: e.color ?? "#6366f1" }}
                  />
                ))}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-5 space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold tracking-tight">
            {formatDate(new Date(`${selectedDay}T00:00:00`), locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openCreate(selectedDay)}
          >
            <PlusIcon />
            {t.calendar.newEvent}
          </Button>
        </div>
        {dayEvents.length === 0 && (
          <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
            {t.calendar.noEvents}
          </p>
        )}
        {dayEvents.map((event) => (
          <div
            key={event.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border bg-card px-3 py-2",
              event.done && "opacity-60"
            )}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => toggleDoneRun.run(event.id, !event.done)}
              disabled={toggleDoneRun.pending}
              className={cn(
                "shrink-0",
                event.done && "text-green-600 hover:text-green-600"
              )}
              aria-label={event.done ? t.calendar.markUndone : t.calendar.markDone}
            >
              {event.done ? <CheckCircle2Icon /> : <CircleIcon />}
            </Button>
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: event.color ?? "#6366f1" }}
            />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate text-sm font-medium",
                  event.done && "line-through"
                )}
              >
                {event.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {event.all_day
                  ? "Dia inteiro"
                  : formatTime(new Date(event.start_at), locale)}
                {event.location ? ` · ${event.location}` : ""}
              </p>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(event)}>
              <PencilIcon />
              <span className="sr-only">Editar</span>
            </Button>
          </div>
        ))}
      </div>

      <EventDialog
        key={`${editing?.id ?? "new"}-${createDay ?? selectedDay}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        event={editing}
        defaultDate={createDay ?? selectedDay}
      />
    </div>
  );
}
