import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { runAgent } from "@/services/ai/agent";
import type { ChatMessage, StreamEvent } from "@/services/ai/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: { message?: string; conversationId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) return NextResponse.json({ error: "empty message" }, { status: 400 });

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }

  let conversationId: string;
  if (body.conversationId) {
    const { data: conv, error: convError } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("id", body.conversationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (convError || !conv) {
      return NextResponse.json({ error: "conversation not found" }, { status: 404 });
    }
    conversationId = conv.id;
  } else {
    const title = message.slice(0, 60);
    const { data, error } = await supabase
      .from("ai_conversations")
      .insert({ user_id: user.id, title })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    conversationId = data.id;
  }

  await supabase.from("ai_messages").insert({
    conversation_id: conversationId,
    user_id: user.id,
    role: "user",
    content: message,
  });

  // Load last 20 messages as context (excluding today's repeated history).
  const { data: historyRows } = await supabase
    .from("ai_messages")
    .select("role, content, data")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(20);

  const history: ChatMessage[] = ((historyRows ?? []) as AiMessageRow[]).map(
    (row) => {
      if (row.role === "user") {
        return { role: "user", content: row.content };
      }
      if (row.role === "assistant") {
        const data = (row.data ?? {}) as {
          tool_calls?: Array<{
            id: string;
            name: string;
            arguments: Record<string, unknown>;
          }>;
        };
        return {
          role: "assistant",
          content: row.content,
          tool_calls: data.tool_calls,
        };
      }
      const data = (row.data ?? {}) as {
        tool_call_id?: string;
        name?: string;
      };
      return {
        role: "tool",
        content: row.content,
        tool_call_id: data.tool_call_id ?? "",
        name: data.name ?? "",
      };
    }
  );

  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("timezone, currency")
    .eq("user_id", user.id)
    .maybeSingle();
  const timezone = prefs?.timezone ?? "Europe/Madrid";
  const currency = prefs?.currency ?? "EUR";

  const encoder = new TextEncoder();

  const persistTurn = async (turn: ChatMessage[]) => {
    const rows = turn.map((m) => {
      if (m.role === "assistant") {
        return {
          conversation_id: conversationId,
          user_id: user.id,
          role: "assistant" as const,
          content: m.content,
          data:
            m.tool_calls && m.tool_calls.length > 0
              ? { tool_calls: m.tool_calls }
              : null,
        };
      }
      return {
        conversation_id: conversationId,
        user_id: user.id,
        role: "tool" as const,
        content: m.content,
        data: { tool_call_id: m.tool_call_id ?? "", name: m.name ?? "" },
      };
    });
    if (rows.length === 0) return;
    try {
      const { error } = await supabase.from("ai_messages").insert(rows);
      if (error) {
        console.error("[ai/chat] failed to persist assistant message", error.message);
      }
    } catch (error) {
      console.error("[ai/chat] failed to persist assistant message", error);
    }
  };

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          // Client disconnected.
        }
      };

      try {
        await runAgent({
          userId: user.id,
          messages: history,
          emit,
          timezone,
          currency,
          onTurn: persistTurn,
        });
        emit({ type: "done", conversationId });
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : "Erro inesperado no assistente.";
        emit({ type: "error", message: errMsg });
      } finally {
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

type AiMessageRow = {
  role: "user" | "assistant" | "tool";
  content: string | null;
  data: unknown;
};

export async function GET() {
  return NextResponse.json({ ok: true });
}
