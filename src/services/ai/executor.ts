import { createClient } from "@/lib/supabase/server";
import type {
  ToolContext,
  ToolExecutionResult,
} from "@/services/ai/types";
import { getToolByName } from "@/services/ai/tools";

/**
 * Validates arguments and executes a single tool.
 * Sensitive/destructive tools are stored as pending_actions instead of being
 * executed directly; the user must confirm via /api/ai/confirm.
 */
export async function executeTool(
  ctx: ToolContext,
  name: string,
  args: Record<string, unknown>
): Promise<ToolExecutionResult> {
  const tool = getToolByName(name);
  if (!tool) {
    return { status: "error", error: `Ferramenta desconhecida: ${name}` };
  }

  const parsed = tool.schema.safeParse(args ?? {});
  if (!parsed.success) {
    const detail = parsed.error.issues
      .slice(0, 3)
      .map((i) => i.path.join(".") || "campo")
      .join(", ");
    return { status: "error", error: `Argumentos inválidos (${detail}).` };
  }

  if (tool.requiresConfirmation) {
    const supabase = await createClient();
    if (!supabase) return { status: "error", error: "database_unavailable" };
    const { data, error } = await supabase
      .from("pending_actions")
      .insert({
        user_id: ctx.userId,
        tool: tool.name,
        args: parsed.data,
      })
      .select("id, tool, args")
      .single();
    if (error) return { status: "error", error: error.message };
    return {
      status: "needs_confirmation",
      actionId: data.id,
      label: tool.description,
      preview: parsed.data,
    };
  }

  return tool.execute(ctx, parsed.data);
}
