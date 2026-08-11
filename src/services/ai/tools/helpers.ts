import type { ZodType } from "zod";

import type {
  ToolContext,
  ToolDefinition,
  ToolExecutionResult,
} from "@/services/ai/types";

type Executor = ToolDefinition["execute"];

export function ok(
  data: unknown,
  summary?: string
): ToolExecutionResult {
  return { status: "ok", data, summary };
}

export function err(error: string): ToolExecutionResult {
  return { status: "error", error };
}

export function notFound(error: string): ToolExecutionResult {
  return { status: "not_found", error };
}

export function defineTool(options: {
  name: string;
  description: string;
  schema: ZodType;
  requiresConfirmation?: boolean;
  execute: Executor;
}): ToolDefinition {
  return options;
}

export async function runSafely(
  ctx: ToolContext,
  args: Record<string, unknown>,
  executor: (ctx: ToolContext, args: Record<string, unknown>) => Promise<ToolExecutionResult>
): Promise<ToolExecutionResult> {
  try {
    return await executor(ctx, args);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro interno na ferramenta.";
    console.error(`[ai:tool] ${message}`, e);
    return err(message);
  }
}

export function isoDateOnly(d: string) {
  return new Date(`${d}T12:00:00`).toISOString();
}
