import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

import env from "@/lib/env";
import {
  FREE_MODEL_LIMITS,
  isFreeModel,
  PAID_MODEL_LIMITS,
} from "@/services/ai/rate-limiter";
import type {
  AIProvider,
  ChatMessage,
  ProviderChatOptions,
  ProviderChatResult,
  ProviderLimits,
  StreamEvent,
  ToolDefinition,
} from "@/services/ai/types";
import { zodToJsonSchema } from "zod-to-json-schema";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export class OpenRouterProvider implements AIProvider {
  readonly name = "openrouter";
  readonly model: string;
  readonly limits: ProviderLimits;
  private client: OpenAI;
  private onRateLimitHeaders?: (headers: Headers) => void;

  constructor(options?: { onRateLimitHeaders?: (headers: Headers) => void }) {
    this.model = env.openRouterModel;
    this.limits = isFreeModel(this.model) ? FREE_MODEL_LIMITS : PAID_MODEL_LIMITS;
    this.onRateLimitHeaders = options?.onRateLimitHeaders;

    this.client = new OpenAI({
      baseURL: OPENROUTER_BASE_URL,
      apiKey: env.openRouterApiKey || "sk-empty",
      defaultHeaders: {
        "HTTP-Referer": env.appUrl || "http://localhost:3000",
        "X-Title": "Personal OS",
      },
      fetch: (url, init) => this.wrappedFetch(url, init),
    });
  }

  private async wrappedFetch(
    url: string | URL | Request,
    init?: RequestInit
  ): Promise<Response> {
    const res = await fetch(url, init);
    if (this.onRateLimitHeaders) {
      try {
        this.onRateLimitHeaders(new Headers(res.headers));
      } catch {
        // ignore header parsing errors
      }
    }
    return res;
  }

  isConfigured(): boolean {
    return Boolean(env.openRouterApiKey);
  }

  async chat(
    messages: ChatMessage[],
    options: ProviderChatOptions
  ): Promise<ProviderChatResult> {
    const params: OpenAI.Chat.ChatCompletionCreateParams = {
      model: this.model,
      messages: messages.map((m) => this.toApiMessage(m)),
      stream: true,
      stream_options: { include_usage: true },
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? (isFreeModel(this.model) ? 1024 : 2048),
    };

    if (options.tools.length > 0) {
      params.tools = options.tools.map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: zodToJsonSchema(tool.schema, {
            $refStrategy: "none",
            target: "openApi3",
          }),
        },
      }));
      params.tool_choice = "auto";
    }

    const stream = await this.client.chat.completions.create(params, {
      signal: options.signal,
    });

    let content = "";
    const toolCallDeltas = new Map<
      string,
      { id: string; name: string; args: string }
    >();
    let usage: ProviderChatResult["usage"];

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content) {
        content += delta.content;
      }
      if (delta?.tool_calls) {
        for (const tc of delta.tool_calls) {
          const index = tc.index ?? 0;
          const current = toolCallDeltas.get(String(index)) ?? {
            id: tc.id ?? "",
            name: "",
            args: "",
          };
          if (tc.id) current.id = tc.id;
          if (tc.function?.name) current.name += tc.function.name;
          if (tc.function?.arguments) current.args += tc.function.arguments;
          toolCallDeltas.set(String(index), current);
        }
      }
      if (chunk.usage) {
        usage = {
          promptTokens: chunk.usage.prompt_tokens,
          completionTokens: chunk.usage.completion_tokens,
        };
      }
    }

    const toolCalls = [...toolCallDeltas.values()]
      .filter((tc) => tc.name)
      .map((tc) => ({
        id: tc.id || `tc_${Math.random().toString(36).slice(2, 8)}`,
        name: tc.name,
        arguments: this.parseArgs(tc.args),
      }));

    return { content: content || null, toolCalls, usage };
  }

  private parseArgs(args: string): Record<string, unknown> {
    if (!args) return {};
    try {
      const parsed = JSON.parse(args);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  private toApiMessage(
    message: ChatMessage
  ): ChatCompletionMessageParam {
    if (message.role === "tool") {
      return {
        role: "tool",
        tool_call_id: message.tool_call_id ?? "",
        content: typeof message.content === "string" ? message.content : "",
      };
    }
    if (message.role === "assistant") {
      const base: ChatCompletionMessageParam = {
        role: "assistant",
        content: message.content,
      };
      if (message.tool_calls && message.tool_calls.length > 0) {
        return {
          ...base,
          tool_calls: message.tool_calls.map((tc) => ({
            id: tc.id,
            type: "function" as const,
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments ?? {}),
            },
          })),
        };
      }
      return base;
    }
    return { role: message.role, content: message.content ?? "" };
  }
}

export function toApiTools(tools: ToolDefinition[]) {
  return tools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: zodToJsonSchema(tool.schema, {
        $refStrategy: "none",
        target: "openApi3",
      }),
    },
  }));
}

export function emit(event: StreamEvent) {
  // placeholder for typed usage
  void event;
}
