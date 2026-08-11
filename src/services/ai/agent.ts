import { getProvider, getRateLimiter } from "@/services/ai";
import { ContextBuilder } from "@/services/ai/context";
import { buildSystemPrompt } from "@/services/ai/prompt";
import { executeTool } from "@/services/ai/executor";
import { allTools } from "@/services/ai/tools";
import type { ChatMessage, StreamEvent } from "@/services/ai/types";

const MAX_ITERATIONS = 6;

export async function runAgent({
  userId,
  messages,
  emit,
  signal,
  timezone,
  currency,
  onTurn,
}: {
  userId: string;
  messages: ChatMessage[];
  emit: (event: StreamEvent) => void;
  signal?: AbortSignal;
  timezone: string;
  currency: string;
  /** Called after each model turn with the full assistant + tool messages. */
  onTurn?: (turn: ChatMessage[]) => Promise<void> | void;
}) {
  const provider = getProvider();
  if (!provider) {
    emit({ type: "error", message: "Assistente de IA não configurado." });
    return;
  }

  const limiter = getRateLimiter();
  if (limiter) {
    const check = limiter.acquire(userId, provider.model);
    if (!check.allowed) {
      emit({
        type: "ratelimit",
        message: "Limite do provedor atingido. Aguarde um instante e tente de novo.",
        retryAfterMs: check.retryAfterMs,
      });
      return;
    }
  }

  const context = await new ContextBuilder(userId, timezone).build();
  const system = buildSystemPrompt(context);
  const ctx = { userId, timezone, currency, locale: "pt-BR" };

  const history: ChatMessage[] = [
    { role: "system", content: system },
    ...messages,
  ];

  emit({ type: "start" });

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await provider.chat(history, {
      tools: allTools(),
      signal,
      temperature: 0.4,
      maxTokens: 1024,
    });

    if (response.toolCalls.length === 0) {
      const text = response.content;
      if (text) emit({ type: "text_delta", text });
      if (onTurn) {
        await onTurn([
          { role: "assistant", content: text, tool_calls: [] },
        ]);
      }
      return;
    }

    history.push({
      role: "assistant",
      content: response.content,
      tool_calls: response.toolCalls,
    });

    const turn: ChatMessage[] = [history[history.length - 1]];

    for (const call of response.toolCalls) {
      const toolLabel = call.name.replaceAll("_", " ");
      emit({ type: "tool_start", name: call.name, label: toolLabel });

      const result = await executeTool(ctx, call.name, call.arguments);

      let summary: string;
      if (result.status === "ok") {
        summary = result.summary ?? "Operação concluída.";
      } else if (result.status === "needs_confirmation") {
        summary = `[REQUER CONFIRMAÇÃO] ação ${call.name}. Informe o usuário e aguarde a confirmação antes de prosseguir.`;
      } else {
        summary = `[ERRO] ${result.error}`;
      }

      history.push({
        role: "tool",
        tool_call_id: call.id,
        name: call.name,
        content: summary,
      });
      turn.push(history[history.length - 1]);

      if (result.status === "ok") {
        emit({ type: "tool_result", name: call.name, result });
      } else if (result.status === "needs_confirmation") {
        emit({
          type: "tool_confirm_required",
          name: call.name,
          actionId: result.actionId,
          label: result.label,
          preview: result.preview,
        });
      } else {
        emit({ type: "tool_result", name: call.name, result });
      }
    }

    if (onTurn) {
      await onTurn(turn);
    }
  }
}
