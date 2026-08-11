"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { toDateInputValue, toTimeInputValue, parseDateTime } from "@/lib/date";
import { useAction } from "@/hooks/use-action";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  type EventInput,
} from "@/features/calendar/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import type { Event } from "@/types/database";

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

const CATEGORIES = ["Pessoal", "Trabalho", "Estudos", "Saúde", "Lazer", "Outro"];

const REMINDERS = [
  { value: "0", label: "Sem lembrete" },
  { value: "10", label: "10 min antes" },
  { value: "30", label: "30 min antes" },
  { value: "60", label: "1 hora antes" },
  { value: "1440", label: "1 dia antes" },
];

export function EventDialog({
  open,
  onOpenChange,
  event,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: Event | null;
  defaultDate: string;
}) {
  const t = useT();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [startDate, setStartDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("09:00");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("10:00");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("Pessoal");
  const [color, setColor] = useState(COLORS[0]);
  const [reminder, setReminder] = useState("0");

  const syncKey = open ? (event?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      const base = event
        ? new Date(event.start_at)
        : new Date(`${defaultDate}T09:00:00`);
      setTitle(event?.title ?? "");
      setAllDay(event?.all_day ?? false);
      setStartDate(toDateInputValue(base));
      setStartTime(toTimeInputValue(base));
      setEndDate(event?.end_at ? toDateInputValue(new Date(event.end_at)) : "");
      setEndTime(event?.end_at ? toTimeInputValue(new Date(event.end_at)) : "10:00");
      setDescription(event?.description ?? "");
      setLocation(event?.location ?? "");
      setCategory(event?.category ?? "Pessoal");
      setColor(event?.color ?? COLORS[0]);
      setReminder("0");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createEvent, {
    onSuccess: close,
    successMessage: "Evento criado",
  });
  const updateRun = useAction((id: string, input: EventInput) => updateEvent(id, input), {
    onSuccess: close,
    successMessage: "Evento atualizado",
  });
  const deleteRun = useAction(deleteEvent, {
    onSuccess: close,
    successMessage: "Evento excluído",
  });

  const buildInput = (): EventInput => {
    const start = allDay
      ? new Date(`${startDate}T00:00:00`).toISOString()
      : parseDateTime(startDate, startTime).toISOString();
    const end = endDate
      ? allDay
        ? new Date(`${endDate}T23:59:59`).toISOString()
        : parseDateTime(endDate, endTime).toISOString()
      : null;
    return {
      title,
      description: description || null,
      start,
      end,
      all_day: allDay,
      location: location || null,
      category,
      color,
      reminderMinutes: Number(reminder) || null,
    };
  };

  const submit = () => {
    if (!title.trim()) return;
    if (event) {
      updateRun.run(event.id, buildInput());
    } else {
      createRun.run(buildInput());
    }
  };

  const pending = createRun.pending || updateRun.pending || deleteRun.pending;

  const startDateTime = allDay
    ? new Date(`${startDate}T00:00:00`)
    : startDate && startTime
      ? parseDateTime(startDate, startTime)
      : null;
  const endDateTime = endDate
    ? allDay
      ? new Date(`${endDate}T23:59:59`)
      : endTime
        ? parseDateTime(endDate, endTime)
        : null
    : null;
  const datesInvalid = !!startDateTime && !!endDateTime && endDateTime.getTime() < startDateTime.getTime();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {event ? t.calendar.editEvent : t.calendar.newEvent}
          </DialogTitle>
          <DialogDescription>
            {t.calendar.selectDate}
          </DialogDescription>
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

          <div className="flex items-center justify-between gap-3">
            <Label className="text-sm font-medium">{t.calendar.allDay}</Label>
            <Switch checked={allDay} onCheckedChange={setAllDay} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t.dashboard.todayLabel}</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            {!allDay && (
              <div className="space-y-2">
                <Label>{t.calendar.time}</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t.common.endDate}</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            {!allDay && (
              <div className="space-y-2">
                <Label>{t.calendar.time}</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            )}
          </div>

          {datesInvalid && (
            <p className="text-xs font-medium text-destructive">
              O fim do compromisso deve ser depois do início.
            </p>
          )}

          <div className="space-y-2">
            <Label>{t.common.description}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.common.description}
            />
          </div>

          <div className="space-y-2">
            <Label>{t.common.location}</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t.common.location}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t.common.category}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.calendar.reminder}</Label>
              <Select value={reminder} onValueChange={setReminder}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REMINDERS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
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
        </div>

        <DialogFooter className="flex items-center gap-2">
          {event && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => deleteRun.run(event.id)}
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
          <Button type="button" onClick={submit} disabled={pending || !title.trim() || datesInvalid}>
            {pending && <Loader2Icon className="animate-spin" />}
            {event ? t.common.save : t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
