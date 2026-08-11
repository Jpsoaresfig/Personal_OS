import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, notFound, ok, runSafely } from "./helpers";
import { toUtc } from "./dates";

const taskSchema = z.object({
  title: z.string().min(1).describe("Título da tarefa"),
  description: z.string().optional(),
  due_at: z
    .string()
    .optional()
    .describe("Prazo em ISO 8601, ex: 2026-08-14 (data) ou com hora"),
  priority: z
    .enum(["low", "medium", "high", "urgent"])
    .optional()
    .describe("Prioridade (padrão: medium)"),
  status: z
    .enum(["backlog", "todo", "in_progress", "done"])
    .optional()
    .describe("Status (padrão: todo)"),
  estimated_minutes: z.number().int().positive().optional(),
});

export const tasksTools = [
  defineTool({
    name: "create_task",
    description:
      "Cria uma tarefa. Use para prazos, obrigações, 'preciso fazer X'. Se não houver data específica, use due_at com a data apropriada ou omita.",
    schema: taskSchema,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");

        const { data, error } = await supabase
          .from("tasks")
          .insert({
            user_id: ctx.userId,
            title: args.title as string,
            description: args.description ?? null,
            due_at: args.due_at ? toUtc(args.due_at as string, ctx.timezone) : null,
            priority: args.priority ?? "medium",
            status: args.status ?? "todo",
            estimated_minutes: args.estimated_minutes ?? null,
          })
          .select()
          .single();
        if (error) return err(error.message);
        return ok(data, "Tarefa criada.");
      }),
  }),
  defineTool({
    name: "update_task",
    description: "Atualiza campos de uma tarefa existente.",
    schema: z.object({
      id: z.string().describe("ID da tarefa"),
      title: z.string().optional(),
      description: z.string().optional(),
      due_at: z.string().optional(),
      priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
      status: z.enum(["backlog", "todo", "in_progress", "done"]).optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const updates: Record<string, unknown> = {};
        for (const key of ["title", "description", "priority", "status"] as const) {
          if (args[key] !== undefined) updates[key] = args[key];
        }
        if (args.due_at !== undefined) {
          updates.due_at = args.due_at
            ? toUtc(args.due_at as string, ctx.timezone)
            : null;
        }
        const { data, error } = await supabase
          .from("tasks")
          .update(updates)
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select()
          .single();
        if (error) return err(error.message);
        if (!data) return notFound("Tarefa não encontrada.");
        return ok(data, "Tarefa atualizada.");
      }),
  }),
  defineTool({
    name: "complete_task",
    description: "Marca uma tarefa como concluída.",
    schema: z.object({ id: z.string() }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("tasks")
          .update({ status: "done", completed_at: new Date().toISOString() })
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("id, title")
          .single();
        if (error) return err(error.message);
        if (!data) return notFound("Tarefa não encontrada.");
        return ok(data, "Tarefa concluída.");
      }),
  }),
  defineTool({
    name: "delete_task",
    description: "Exclui uma tarefa. Requer confirmação.",
    schema: z.object({ id: z.string() }),
    requiresConfirmation: true,
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("tasks")
          .delete()
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("title")
          .single();
        if (error) return err(error.message);
        if (!data) return notFound("Tarefa não encontrada.");
        return ok(data, "Tarefa excluída.");
      }),
  }),
  defineTool({
    name: "search_tasks",
    description:
      "Busca tarefas por status, prioridade ou texto. Use para 'o que está atrasado?', 'quais tarefas tenho?'.",
    schema: z.object({
      status: z.enum(["backlog", "todo", "in_progress", "done"]).optional(),
      priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
      query: z.string().optional(),
      due_before: z
        .string()
        .optional()
        .describe("Data limite ISO (tarefas com prazo até aqui)"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("tasks")
          .select("id, title, status, priority, due_at, completed_at")
          .eq("user_id", ctx.userId)
          .order("due_at", { ascending: true, nullsFirst: false });
        if (args.status) query = query.eq("status", args.status as string);
        if (args.priority) query = query.eq("priority", args.priority as string);
        if (args.query) query = query.ilike("title", `%${args.query}%`);
        if (args.due_before)
          query = query.lte("due_at", toUtc(args.due_before as string, ctx.timezone));
        const { data, error } = await query.limit(50);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} tarefas encontradas.`);
      }),
  }),
];
