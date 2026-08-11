import type { ZodType } from "zod";

export type ChatRole = "system" | "user" | "assistant" | "tool";

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type ChatMessage = {
  role: ChatRole;
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
};

export type ToolExecutionResult =
  | { status: "ok"; data: unknown; summary?: string }
  | { status: "error"; error: string }
  | { status: "needs_confirmation"; actionId: string; label: string; preview: unknown }
  | { status: "not_found"; error: string };

export type ToolDefinition = {
  name: string;
  description: string;
  schema: ZodType;
  /** Sensitive/destructive actions must be confirmed by the user. */
  requiresConfirmation?: boolean;
  execute: (
    ctx: ToolContext,
    args: Record<string, unknown>
  ) => Promise<ToolExecutionResult>;
};

export type ToolContext = {
  userId: string;
  timezone: string;
  currency: string;
  locale: string;
};

export type ProviderLimits = {
  requestsPerMinute: number;
  requestsPerDay: number;
  /** Conservative safety margin (0..1) — leave headroom on shared/free tiers. */
  headroom: number;
};

export type StreamEvent =
  | { type: "start" }
  | { type: "tool_start"; name: string; label: string }
  | { type: "tool_result"; name: string; result: ToolExecutionResult }
  | { type: "tool_confirm_required"; name: string; actionId: string; label: string; preview: unknown }
  | { type: "text_delta"; text: string }
  | { type: "done"; conversationId: string; messageId?: string }
  | { type: "ratelimit"; message: string; retryAfterMs?: number }
  | { type: "error"; message: string };

export type ProviderChatOptions = {
  tools: ToolDefinition[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
};

export type ProviderChatResult = {
  content: string | null;
  toolCalls: ToolCall[];
  usage?: { promptTokens?: number; completionTokens?: number };
};

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  readonly limits: ProviderLimits;
  chat(
    messages: ChatMessage[],
    options: ProviderChatOptions
  ): Promise<ProviderChatResult>;
}

export type AgentContextData = {
  user: {
    firstName: string;
    city?: string | null;
    university?: string | null;
    course?: string | null;
  };
  preferences: {
    timezone: string;
    currency: string;
    aiProactive: boolean;
    aiSuggestions: boolean;
    financialAlerts: boolean;
    academicAlerts: boolean;
  };
  memory: string[];
  today: {
    date: string;
    events: string[];
    tasks: string[];
    bills: string[];
  };
};
