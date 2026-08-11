"use client";

import type { StreamEvent } from "@/services/ai/types";

export async function sendAiMessage({
  message,
  conversationId,
  onEvent,
  signal,
}: {
  message: string;
  conversationId: string | null;
  onEvent: (event: StreamEvent) => void;
  signal?: AbortSignal;
}) {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversationId }),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "Erro de conexão");
    throw new Error(text || "Erro ao enviar mensagem");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      if (!frame.startsWith("data: ")) continue;
      try {
        const event = JSON.parse(frame.slice(6)) as StreamEvent;
        onEvent(event);
      } catch {
        // ignore malformed frame
      }
    }
  }
}

export async function confirmPendingAction(actionId: string, confirm: boolean) {
  const res = await fetch("/api/ai/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actionId, confirm }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Erro ao confirmar ação");
  }
  return res.json();
}

export async function fetchConversationMessages(conversationId: string) {
  const res = await fetch(`/api/ai/conversations/${conversationId}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Erro ao carregar mensagens");
  const data = (await res.json()) as {
    messages: Array<{
      id: string;
      role: "user" | "assistant" | "tool";
      content: string | null;
      data: unknown;
    }>;
  };
  return data.messages;
}

export async function deleteConversation(conversationId: string) {
  const res = await fetch(`/api/ai/conversations?id=${encodeURIComponent(conversationId)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Erro ao excluir conversa");
  return res.json();
}

export async function renameConversation(conversationId: string, title: string) {
  const res = await fetch("/api/ai/conversations", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: conversationId, title }),
  });
  if (!res.ok) throw new Error("Erro ao renomear conversa");
  return res.json();
}
