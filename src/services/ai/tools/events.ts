import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, notFound, ok, runSafely } from "./helpers";
import { toUtc } from "./dates";

const eventFields = {
  title: z.string().min(1).describe("Título do evento"),
  start_at: z
    .string()
    .describe('Data/hora de início em ISO 8601, ex: "2026-08-12T15:00:00"'),
  end_at: z
    .string()
    .optional()
    .describe("Data/hora de fim em ISO 8601 (opcional)"),
  all_day: z.boolean().optional().describe("Evento de dia inteiro"),
  location: z.string().optional(),
  description: z.string().optional(),
  color: z.string().optional(),
};

const createSchema = z.object({
  title: z.string().min(1),
  start_at: z.string(),
  end_at: z.string().optional(),
  all_day: z.boolean().optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  reminder_minutes: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Minutos antes para criar um lembrete"),
});

export const eventsTools = [
  defineTool({
    name: "create_event",
    description:
      "Cria um evento na agenda do usuário. Use para reuniões, aulas, compromissos. Datas em ISO 8601 sem timezone (interpretadas no fuso do usuário).",
    schema: createSchema,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");

        const startAt = toUtc(args.start_at as string, ctx.timezone);
        const endAt = args.end_at
          ? toUtc(args.end_at as string, ctx.timezone)
          : null;

        const { data, error } = await supabase
          .from("events")
          .insert({
            user_id: ctx.userId,
            title: args.title as string,
            start_at: startAt,
            end_at: endAt,
            all_day: args.all_day ?? false,
            location: args.location ?? null,
            description: args.description ?? null,
          })
          .select()
          .single();

        if (error) return err(error.message);

        if (args.reminder_minutes) {
          const remindAt = new Date(
            new Date(startAt).getTime() -
              (args.reminder_minutes as number) * 60_000
          ).toISOString();
          await supabase.from("reminders").insert({
            user_id: ctx.userId,
            entity_type: "event",
            entity_id: data.id,
            remind_at: remindAt,
          });
        }

        return ok(data, "Evento criado.");
      }),
  }),
  defineTool({
    name: "update_event",
    description:
      "Atualiza um evento existente. Informe apenas os campos a alterar.",
    schema: z.object({
      id: z.string().describe("ID do evento"),
      ...eventFields,
      title: eventFields.title.optional(),
      start_at: eventFields.start_at.optional(),
    }),
    requiresConfirmation: false,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");

        const updates: Record<string, unknown> = {};
        for (const key of [
          "title",
          "end_at",
          "all_day",
          "location",
          "description",
          "color",
        ] as const) {
          if (args[key] !== undefined) updates[key] = args[key];
        }
        if (args.start_at !== undefined) {
          updates.start_at = toUtc(args.start_at as string, ctx.timezone);
        }
        if (args.end_at !== undefined) {
          updates.end_at = toUtc(args.end_at as string, ctx.timezone);
        }

        const { data, error } = await supabase
          .from("events")
          .update(updates)
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select()
          .single();
        if (error) return err(error.message);
        if (!data) return notFound("Evento não encontrado.");
        return ok(data, "Evento atualizado.");
      }),
  }),
  defineTool({
    name: "delete_event",
    description: "Exclui um evento. Requer confirmação do usuário.",
    schema: z.object({ id: z.string().describe("ID do evento") }),
    requiresConfirmation: true,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("events")
          .delete()
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("title")
          .single();
        if (error) return err(error.message);
        if (!data) return notFound("Evento não encontrado.");
        return ok(data, "Evento excluído.");
      }),
  }),
  defineTool({
    name: "search_events",
    description:
      "Busca eventos em um período. Use para responder 'o que tenho amanhã?', 'próximos compromissos'.",
    schema: z.object({
      from: z
        .string()
        .optional()
        .describe("Início do período (data ou ISO), opcional"),
      to: z.string().optional().describe("Fim do período, opcional"),
      query: z.string().optional().describe("Texto para filtrar por título"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");

        let query = supabase
          .from("events")
          .select("id, title, start_at, end_at, all_day, location")
          .eq("user_id", ctx.userId)
          .order("start_at");

        if (args.from) query = query.gte("start_at", toUtc(args.from as string, ctx.timezone));
        if (args.to) query = query.lte("start_at", toUtc(args.to as string, ctx.timezone));
        if (args.query) query = query.ilike("title", `%${args.query}%`);

        const { data, error } = await query.limit(50);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} eventos encontrados.`);
      }),
  }),
  defineTool({
    name: "create_reminder",
    description:
      "Cria um lembrete para um horário específico. Use para 'me lembra de...'.",
    schema: z.object({
      text: z.string().min(1).describe("Texto do lembrete"),
      remind_at: z
        .string()
        .describe('Data/hora do lembrete em ISO 8601, ex: "2026-08-12T09:00:00"'),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("reminders")
          .insert({
            user_id: ctx.userId,
            entity_type: "reminder",
            remind_at: toUtc(args.remind_at as string, ctx.timezone),
          })
          .select()
          .single();
        if (error) return err(error.message);
        return ok(data, "Lembrete criado.");
      }),
  }),
];
