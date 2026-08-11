import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { defineTool, err, ok, runSafely } from "./helpers";
import { toUtc } from "./dates";

async function resolveSubjectId(
  userId: string,
  subject: string | undefined
): Promise<string | null> {
  if (!subject) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("subjects")
    .select("id")
    .eq("user_id", userId)
    .ilike("name", subject)
    .maybeSingle();
  if (data) return data.id;
  const { data: created } = await supabase
    .from("subjects")
    .insert({ user_id: userId, name: subject })
    .select("id")
    .single();
  return created?.id ?? null;
}

export const studiesTools = [
  defineTool({
    name: "create_subject",
    description: "Cria uma disciplina/matéria (ex: 'BPM', 'Métodos de Pesquisa').",
    schema: z.object({
      name: z.string().min(1),
      professor: z.string().optional(),
      semester: z.string().optional(),
      color: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const { data, error } = await supabase
          .from("subjects")
          .insert({
            user_id: ctx.userId,
            name: args.name as string,
            professor: args.professor ?? null,
            semester: args.semester ?? null,
            color: args.color ?? null,
          })
          .select("id, name")
          .single();
        if (error) return err(error.message);
        return ok(data, "Disciplina criada.");
      }),
  }),
  defineTool({
    name: "create_assignment",
    description:
      "Cria um trabalho acadêmico (assignment) com disciplina e prazo. Use para 'trabalho de X', 'entregar paper', dissertação.",
    schema: z.object({
      title: z.string().min(1),
      subject: z.string().optional(),
      description: z.string().optional(),
      due_at: z.string().optional().describe("Prazo em ISO 8601"),
      priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const subjectId = await resolveSubjectId(
          ctx.userId,
          args.subject as string | undefined
        );
        const { data, error } = await supabase
          .from("assignments")
          .insert({
            user_id: ctx.userId,
            subject_id: subjectId,
            title: args.title as string,
            description: args.description ?? null,
            due_at: args.due_at ? toUtc(args.due_at as string, ctx.timezone) : null,
            priority: args.priority ?? "high",
          })
          .select("id, title, due_at, status, priority")
          .single();
        if (error) return err(error.message);
        return ok(data, "Trabalho acadêmico criado.");
      }),
  }),
  defineTool({
    name: "update_assignment",
    description: "Atualiza um trabalho acadêmico (status, prazo, prioridade).",
    schema: z.object({
      id: z.string(),
      title: z.string().optional(),
      description: z.string().optional(),
      due_at: z.string().optional(),
      status: z
        .enum(["pending", "in_progress", "submitted", "graded"])
        .optional(),
      priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const updates: Record<string, unknown> = {};
        for (const key of ["title", "description", "status", "priority"] as const) {
          if (args[key] !== undefined) updates[key] = args[key];
        }
        if (args.due_at !== undefined)
          updates.due_at = args.due_at
            ? toUtc(args.due_at as string, ctx.timezone)
            : null;
        const { data, error } = await supabase
          .from("assignments")
          .update(updates)
          .eq("id", args.id as string)
          .eq("user_id", ctx.userId)
          .select("id, title")
          .single();
        if (error) return err(error.message);
        if (!data) return err("Trabalho não encontrado.");
        return ok(data, "Trabalho atualizado.");
      }),
  }),
  defineTool({
    name: "create_exam",
    description:
      "Registra uma prova/data de exame de uma disciplina. Use para 'tenho prova de X dia Y'.",
    schema: z.object({
      subject: z.string().optional(),
      title: z.string().optional().describe("Título da prova (padrão: disciplina)"),
      exam_date: z.string().describe('Data da prova em ISO, ex: "2026-09-10"'),
      start_at: z.string().optional().describe("Hora, ex: '14:00'"),
      location: z.string().optional(),
      content: z.string().optional().describe("Conteúdo/matéria da prova"),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const subjectId = await resolveSubjectId(
          ctx.userId,
          args.subject as string | undefined
        );
        const title =
          (args.title as string | undefined) ??
          (args.subject as string | undefined) ??
          "Prova";
        const { data, error } = await supabase
          .from("exams")
          .insert({
            user_id: ctx.userId,
            subject_id: subjectId,
            title,
            exam_date: args.exam_date as string,
            start_at: args.start_at ?? null,
            location: args.location ?? null,
            content: args.content ?? null,
          })
          .select("id, title, exam_date")
          .single();
        if (error) return err(error.message);
        return ok(data, "Prova registrada.");
      }),
  }),
  defineTool({
    name: "create_study_session",
    description:
      "Registra uma sessão de estudo (matéria, duração, tópico). Use para 'estudei 2h de BPM'.",
    schema: z.object({
      subject: z.string().optional(),
      topic: z.string().optional(),
      duration_minutes: z.number().int().positive().default(60),
      studied_at: z.string().optional().describe("Data em ISO, ex: 2026-08-12"),
      productivity: z.number().int().min(1).max(5).optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const subjectId = await resolveSubjectId(
          ctx.userId,
          args.subject as string | undefined
        );
        const { data, error } = await supabase
          .from("study_sessions")
          .insert({
            user_id: ctx.userId,
            subject_id: subjectId,
            topic: args.topic ?? null,
            duration_minutes: args.duration_minutes,
            studied_at: args.studied_at ?? new Date().toISOString().slice(0, 10),
            productivity: args.productivity ?? null,
          })
          .select("id, duration_minutes, topic")
          .single();
        if (error) return err(error.message);
        return ok(data, "Sessão de estudo registrada.");
      }),
  }),
  defineTool({
    name: "get_academic_summary",
    description:
      "Resumo acadêmico: trabalhos pendentes, próximas provas e horas de estudo recentes. Use para 'como vão os estudos?', 'o que falta entregar?'.",
    schema: z.object({}),
    execute: (ctx) =>
      runSafely(ctx, {}, async (ctx) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        const [assignments, exams, sessions] = await Promise.all([
          supabase
            .from("assignments")
            .select("id, title, due_at, status, priority, subjects(name)")
            .eq("user_id", ctx.userId)
            .in("status", ["pending", "in_progress"])
            .order("due_at"),
          supabase
            .from("exams")
            .select("id, title, exam_date, subjects(name)")
            .eq("user_id", ctx.userId)
            .gte("exam_date", new Date().toISOString().slice(0, 10))
            .order("exam_date")
            .limit(10),
          supabase
            .from("study_sessions")
            .select("duration_minutes, studied_at")
            .eq("user_id", ctx.userId)
            .gte("studied_at", new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)),
        ]);
        const hours = (sessions.data ?? []).reduce(
          (acc, s) => acc + Number((s as { duration_minutes: number }).duration_minutes),
          0
        );
        return ok({
          assignments: assignments.data ?? [],
          exams: exams.data ?? [],
          studiedMinutesLast7Days: hours,
        });
      }),
  }),
  defineTool({
    name: "search_assignments",
    description: "Busca trabalhos acadêmicos por status ou texto.",
    schema: z.object({
      status: z.enum(["pending", "in_progress", "submitted", "graded"]).optional(),
      query: z.string().optional(),
    }),
    execute: (ctx, args) =>
      runSafely(ctx, args, async (ctx, args) => {
        const supabase = await createClient();
        if (!supabase) return err("database_unavailable");
        let query = supabase
          .from("assignments")
          .select("id, title, due_at, status, priority, subjects(name)")
          .eq("user_id", ctx.userId)
          .order("due_at");
        if (args.status) query = query.eq("status", args.status as string);
        if (args.query) query = query.ilike("title", `%${args.query}%`);
        const { data, error } = await query.limit(50);
        if (error) return err(error.message);
        return ok(data ?? [], `${(data ?? []).length} trabalho(s) encontrado(s).`);
      }),
  }),
];
