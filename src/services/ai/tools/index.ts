import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import type {
  ToolContext,
  ToolDefinition,
  ToolExecutionResult,
} from "@/services/ai/types";
import { eventsTools } from "./events";
import { tasksTools } from "./tasks";
import { financeTools } from "./finance";
import { studiesTools } from "./studies";
import { lifeTools } from "./life";
import { queriesTools } from "./queries";

const confirmActionTool: ToolDefinition = {
  name: "confirm_action",
  description:
    "Executa uma ação pendente que requer confirmação (identificada pelo actionId). Use SOMENTE após o usuário confirmar explicitamente (ex: 'sim', 'pode pagar', 'confirma').",
  schema: z.object({ action_id: z.string().describe("ID da ação pendente") }),
  execute: async (ctx: ToolContext, args) =>
    executePending(ctx, args.action_id as string, "confirm"),
};

const cancelActionTool: ToolDefinition = {
  name: "cancel_action",
  description:
    "Cancela uma ação pendente (identificada pelo actionId) que o usuário não deseja executar.",
  schema: z.object({ action_id: z.string() }),
  execute: async (ctx: ToolContext, args) =>
    executePending(ctx, args.action_id as string, "cancel"),
};

async function executePending(
  ctx: ToolContext,
  actionId: string,
  mode: "confirm" | "cancel"
): Promise<ToolExecutionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { status: "error", error: "database_unavailable" };
  }
  const { data: pending, error } = await supabase
    .from("pending_actions")
    .select("id, tool, args, status")
    .eq("id", actionId)
    .eq("user_id", ctx.userId)
    .single();
  if (error || !pending) {
    return { status: "error", error: "Ação pendente não encontrada ou expirada." };
  }
  if (pending.status !== "pending") {
    return { status: "error", error: "Esta ação já foi processada." };
  }

  if (mode === "cancel") {
    await supabase
      .from("pending_actions")
      .update({ status: "cancelled" })
      .eq("id", actionId);
    return { status: "ok", data: { cancelled: true }, summary: "Ação cancelada." };
  }

  const tool = getToolByName(pending.tool);
  if (!tool) {
    await supabase
      .from("pending_actions")
      .update({ status: "cancelled" })
      .eq("id", actionId);
    return { status: "error", error: "Ferramenta não encontrada." };
  }
  const result = await tool.execute(ctx, (pending.args ?? {}) as Record<string, unknown>);
  await supabase
    .from("pending_actions")
    .update({ status: result.status === "ok" ? "confirmed" : "cancelled" })
    .eq("id", actionId);
  return result;
}

export const toolRegistry: ToolDefinition[] = [
  ...eventsTools,
  ...tasksTools,
  ...financeTools,
  ...studiesTools,
  ...lifeTools,
  ...queriesTools,
  confirmActionTool,
  cancelActionTool,
];

export function getToolByName(name: string): ToolDefinition | undefined {
  return toolRegistry.find((tool) => tool.name === name);
}

export const allTools = () => toolRegistry;
