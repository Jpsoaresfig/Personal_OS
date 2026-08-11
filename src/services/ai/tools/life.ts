import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, ok, runSafely } from "./helpers";

export const lifeTools = [
  defineTool({
    name: "create_trip",
    description:
      "Cria uma viagem com destino e datas. Use para 'vou viajar para X em Y'.",
    schema: z.object({
      destination: z.string().min(1),
      start_date: z.string().describe('Data de ida em ISO, ex: "2026-09-20"'),
      end_date: z.string().describe('Data de volta em ISO, ex: "2026-09-27"'),
      departure_time: z.string().optional().describe('Hora de ida em HH:mm, ex: "14:30"'),
      return_time: z.string().optional().describe('Hora de volta em HH:mm, ex: "18:45"'),
      budget: z.number().positive().optional(),
      notes: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("trips")
          .insert({
            user_id: ctx.userId,
            destination: args.destination as string,
            start_date: args.start_date as string,
            end_date: args.end_date as string,
            departure_time: args.departure_time ?? null,
            return_time: args.return_time ?? null,
            budget: args.budget ?? null,
            notes: args.notes ?? null,
            currency: ctx.currency,
          })
          .select("id, destination, start_date, end_date, departure_time, return_time")
          .single();
        if (error) return err(error.message);
        return ok(data, "Viagem criada.");
      }),
  }),
  defineTool({
    name: "add_trip_item",
    description:
      "Adiciona um item a uma viagem (voo, hotel, atividade, reserva, documento).",
    schema: z.object({
      trip_id: z.string(),
      type: z
        .enum(["flight", "hotel", "activity", "reservation", "document", "other"])
        .default("other"),
      title: z.string().min(1),
      details: z.string().optional(),
      cost: z.number().positive().optional(),
      at_time: z.string().optional().describe("Data/hora ISO do item"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("trip_items")
          .insert({
            user_id: ctx.userId,
            trip_id: args.trip_id as string,
            type: args.type as string,
            title: args.title as string,
            details: args.details ?? null,
            cost: args.cost ?? null,
            currency: ctx.currency,
            at_time: args.at_time ? new Date(args.at_time as string).toISOString() : null,
          })
          .select("id, title, type")
          .single();
        if (error) return err(error.message);
        return ok(data, "Item adicionado à viagem.");
      }),
  }),
  defineTool({
    name: "search_trips",
    description: "Busca viagens (planejadas, em andamento, concluídas).",
    schema: z.object({
      status: z.enum(["planned", "ongoing", "completed", "cancelled"]).optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("trips")
          .select("id, destination, start_date, end_date, status")
          .eq("user_id", ctx.userId)
          .order("start_date");
        if (args.status) query = query.eq("status", args.status as string);
        const { data, error } = await query.limit(20);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} viagem(ns) encontrada(s).`);
      }),
  }),
  defineTool({
    name: "add_shopping_item",
    description:
      "Adiciona um item a uma lista de compras. Cria a lista 'supermercado' se não existir.",
    schema: z.object({
      item: z.string().min(1),
      list: z.string().optional().describe("Nome da lista (padrão: supermercado)"),
      quantity: z.number().int().positive().optional(),
      category: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const listName = (args.list as string) || "supermercado";
        let listId: string;
        const { data: existing } = await supabase
          .from("shopping_lists")
          .select("id")
          .eq("user_id", ctx.userId)
          .ilike("name", listName)
          .maybeSingle();
        if (existing) {
          listId = existing.id;
        } else {
          const { data: created, error: listError } = await supabase
            .from("shopping_lists")
            .insert({ user_id: ctx.userId, name: listName })
            .select("id")
            .single();
          if (listError) return err(listError.message);
          listId = created.id;
        }
        const { data, error } = await supabase
          .from("shopping_items")
          .insert({
            user_id: ctx.userId,
            list_id: listId,
            name: args.item as string,
            quantity: args.quantity ?? 1,
            category: args.category ?? null,
          })
          .select("id, name, quantity")
          .single();
        if (error) return err(error.message);
        return ok(data, "Item adicionado à lista de compras.");
      }),
  }),
  defineTool({
    name: "search_shopping",
    description:
      "Lista itens pendentes de compra (não marcados). Use para 'o que preciso comprar?'.",
    schema: z.object({ list: z.string().optional() }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("shopping_items")
          .select("id, name, quantity, category, checked, shopping_lists(name)")
          .eq("user_id", ctx.userId)
          .eq("checked", false)
          .order("position");
        if (args.list) query = query.ilike("shopping_lists.name", `%${args.list}%`);
        const { data, error } = await query.limit(50);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} item(ns) na lista.`);
      }),
  }),
  defineTool({
    name: "create_note",
    description:
      "Cria uma nota rápida com título e conteúdo. Use para 'anota que...', 'guarda isso'.",
    schema: z.object({
      title: z.string().optional(),
      content: z.string().min(1),
      category: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const title =
          (args.title as string) ?? (args.content as string).slice(0, 40);
        const { data, error } = await supabase
          .from("notes")
          .insert({
            user_id: ctx.userId,
            title,
            content: args.content as string,
            category: args.category ?? null,
          })
          .select("id, title")
          .single();
        if (error) return err(error.message);
        return ok(data, "Nota criada.");
      }),
  }),
  defineTool({
    name: "create_home_task",
    description:
      "Cria uma tarefa doméstica (limpeza, manutenção, rotina de casa). Use para 'preciso limpar a casa', 'trocar o filtro'.",
    schema: z.object({
      title: z.string().min(1),
      area: z.string().optional().describe("Ambiente, ex: cozinha"),
      due_at: z.string().optional().describe("Prazo em ISO 8601"),
      frequency: z.string().optional().describe("Frequência, ex: semanal"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("home_tasks")
          .insert({
            user_id: ctx.userId,
            title: args.title as string,
            area: args.area ?? null,
            due_at: args.due_at ? new Date(args.due_at as string).toISOString() : null,
            frequency: args.frequency ?? null,
          })
          .select("id, title")
          .single();
        if (error) return err(error.message);
        return ok(data, "Tarefa doméstica criada.");
      }),
  }),
  defineTool({
    name: "complete_home_task",
    description: "Marca uma tarefa doméstica como concluída.",
    schema: z.object({ id: z.string() }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("home_tasks")
          .update({ done: true, completed_at: new Date().toISOString() })
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("id, title")
          .single();
        if (error) return err(error.message);
        if (!data) return err("Tarefa não encontrada.");
        return ok(data, "Tarefa doméstica concluída.");
      }),
  }),
  defineTool({
    name: "search_notes",
    description: "Busca notas por texto.",
    schema: z.object({ query: z.string().min(1) }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const q = `%${args.query}%`;
        const { data, error } = await supabase
          .from("notes")
          .select("id, title, content, category, updated_at")
          .eq("user_id", ctx.userId)
          .or(`title.ilike.${q},content.ilike.${q}`)
          .order("updated_at", { ascending: false })
          .limit(20);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} nota(s) encontrada(s).`);
      }),
  }),
];
