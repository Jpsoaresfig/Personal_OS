import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, ok, runSafely } from "./helpers";

function dayStartUtc(offsetDays: number, timezone: string): Date {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
  const d = new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day) + offsetDays
    )
  );
  return d;
}

export const queriesTools = [
  defineTool({
    name: "get_daily_schedule",
    description:
      "Retorna a agenda de um dia específico (eventos, tarefas e contas). Use para 'o que tenho hoje?', 'minha agenda de amanhã'.",
    schema: z.object({
      date: z
        .string()
        .optional()
        .describe('Data em ISO (YYYY-MM-DD). Padrão: hoje. Use day_offset para hoje/amanhã.'),
      day_offset: z
        .number()
        .int()
        .describe("0=hoje, 1=amanhã, -1=ontem. Use se o usuário disser 'hoje'/'amanhã'."),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");

        let start: Date;
        if (typeof args.date === "string") {
          start = new Date(`${args.date}T00:00:00`);
        } else {
          start = dayStartUtc(typeof args.day_offset === "number" ? args.day_offset : 0, ctx.timezone);
        }
        const end = new Date(start.getTime() + 864e5);
        const startIso = start.toISOString();
        const endIso = end.toISOString();

        const [events, tasks, bills] = await Promise.all([
          supabase
            .from("events")
            .select("id, title, start_at, end_at, location, all_day")
            .eq("user_id", ctx.userId)
            .gte("start_at", startIso)
            .lt("start_at", endIso)
            .order("start_at"),
          supabase
            .from("tasks")
            .select("id, title, status, priority, due_at")
            .eq("user_id", ctx.userId)
            .gte("due_at", startIso)
            .lt("due_at", endIso)
            .order("due_at"),
          supabase
            .from("bills")
            .select("id, name, amount, currency, due_date, status")
            .eq("user_id", ctx.userId)
            .eq("due_date", start.toISOString().slice(0, 10)),
        ]);

        return ok({
          date: start.toISOString().slice(0, 10),
          events: events.data ?? [],
          tasks: tasks.data ?? [],
          bills: bills.data ?? [],
        });
      }),
  }),
  defineTool({
    name: "get_week_schedule",
    description:
      "Agenda dos próximos 7 dias (eventos, tarefas e contas). Use para 'o que tenho essa semana?', 'minha semana'.",
    schema: z.object({}),
    execute: (ctx) =>
      runSafely(ctx, {}, async (ctx) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const start = dayStartUtc(0, ctx.timezone);
        const end = new Date(start.getTime() + 7 * 864e5);
        const startIso = start.toISOString();
        const endIso = end.toISOString();

        const [events, tasks, bills] = await Promise.all([
          supabase
            .from("events")
            .select("title, start_at, end_at, location")
            .eq("user_id", ctx.userId)
            .gte("start_at", startIso)
            .lt("start_at", endIso)
            .order("start_at"),
          supabase
            .from("tasks")
            .select("title, status, priority, due_at")
            .eq("user_id", ctx.userId)
            .gte("due_at", startIso)
            .lt("due_at", endIso)
            .order("due_at"),
          supabase
            .from("bills")
            .select("name, amount, currency, due_date, status")
            .eq("user_id", ctx.userId)
            .gte("due_date", startIso.slice(0, 10))
            .lte("due_date", endIso.slice(0, 10))
            .order("due_date"),
        ]);

        return ok({
          events: events.data ?? [],
          tasks: tasks.data ?? [],
          bills: bills.data ?? [],
        });
      }),
  }),
  defineTool({
    name: "detect_conflicts",
    description:
      "Detecta conflitos de agenda (eventos sobrepostos) e dias sobrecarregados nos próximos 7 dias.",
    schema: z.object({}),
    execute: (ctx) =>
      runSafely(ctx, {}, async (ctx) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const start = dayStartUtc(0, ctx.timezone);
        const end = new Date(start.getTime() + 7 * 864e5);
        const { data } = await supabase
          .from("events")
          .select("id, title, start_at, end_at")
          .eq("user_id", ctx.userId)
          .gte("start_at", start.toISOString())
          .lt("start_at", end.toISOString())
          .order("start_at");
        const events = (data ?? []) as Array<{
          id: string;
          title: string;
          start_at: string;
          end_at: string | null;
        }>;

        const overlaps: Array<{ a: string; b: string }> = [];
        for (let i = 0; i < events.length; i++) {
          for (let j = i + 1; j < events.length; j++) {
            const x = events[i];
            const y = events[j];
            if (!x.end_at || !y.end_at) continue;
            const xs = new Date(x.start_at).getTime();
            const xe = new Date(x.end_at).getTime();
            const ys = new Date(y.start_at).getTime();
            const ye = new Date(y.end_at).getTime();
            if (xs < ye && ys < xe) {
              overlaps.push({ a: x.title, b: y.title });
            }
          }
        }

        const counts = new Map<string, number>();
        for (const e of events) {
          const day = new Date(e.start_at).toISOString().slice(0, 10);
          counts.set(day, (counts.get(day) ?? 0) + 1);
        }
        const overloadedDays = [...counts.entries()]
          .filter(([, count]) => count >= 4)
          .map(([day, count]) => ({ day, count }));

        return ok({ overlaps, overloadedDays });
      }),
  }),
  defineTool({
    name: "suggest_schedule",
    description:
      "Analisa a semana atual e sugere horários livres para tarefas e estudos. Use para 'organiza minha semana', 'quando posso estudar?'.",
    schema: z.object({}),
    execute: (ctx) =>
      runSafely(ctx, {}, async (ctx) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const start = dayStartUtc(0, ctx.timezone);
        const end = new Date(start.getTime() + 7 * 864e5);

        const [events, tasks] = await Promise.all([
          supabase
            .from("events")
            .select("title, start_at, end_at")
            .eq("user_id", ctx.userId)
            .gte("start_at", start.toISOString())
            .lt("start_at", end.toISOString())
            .order("start_at"),
          supabase
            .from("tasks")
            .select("id, title, priority, due_at, status, estimated_minutes")
            .eq("user_id", ctx.userId)
            .in("status", ["todo", "in_progress"])
            .order("due_at"),
        ]);

        const eventsByDay = new Map<
          string,
          Array<{ title: string; start_at: string; end_at: string | null }>
        >();
        for (const e of (events.data ?? []) as Array<{
          title: string;
          start_at: string;
          end_at: string | null;
        }>) {
          const day = new Date(e.start_at).toISOString().slice(0, 10);
          const list = eventsByDay.get(day) ?? [];
          list.push(e);
          eventsByDay.set(day, list);
        }

        const freeSlots: Array<{ day: string; slots: string[] }> = [];
        for (let i = 0; i < 7; i++) {
          const d = new Date(start.getTime() + i * 864e5);
          const dayKey = d.toISOString().slice(0, 10);
          const dayEvents = (eventsByDay.get(dayKey) ?? []) as Array<{
            start_at: string;
            end_at: string | null;
          }>;
          const busy: Array<[number, number]> = dayEvents
            .filter((e) => e.end_at)
            .map((e) => [
              new Date(e.start_at).getTime(),
              new Date(e.end_at as string).getTime(),
            ]);
          const slots: string[] = [];
          for (const [startMs, endMs] of [
            [9, 12],
            [15, 19],
          ] as Array<[number, number]>) {
            const slotStart = new Date(d);
            slotStart.setHours(startMs, 0, 0, 0);
            const slotEnd = new Date(d);
            slotEnd.setHours(endMs, 0, 0, 0);
            const free = !busy.some(
              ([bs, be]) => slotStart.getTime() < be && bs < slotEnd.getTime()
            );
            if (free) {
              slots.push(
                `${slotStart.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}–${slotEnd.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
              );
            }
          }
          if (slots.length > 0) {
            freeSlots.push({
              day: new Date(d).toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "short",
              }),
              slots,
            });
          }
        }

        return ok({
          freeSlots,
          pendingTasks: tasks.data ?? [],
          tip: "Priorize tarefas urgentes nas primeiras horas livres do dia.",
        });
      }),
  }),
];
