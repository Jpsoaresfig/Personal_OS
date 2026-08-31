"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { BrandMark } from "@/components/brand-logo";
import {
  confirmPendingAction,
  deleteConversation,
  fetchConversationMessages,
  sendAiMessage,
} from "@/features/ai/api";
import type { StreamEvent, ToolExecutionResult } from "@/services/ai/types";
import type { AiConversation } from "@/types/database";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  SparklesIcon,
  SendIcon,
  Loader2Icon,
  CheckCircle2Icon,
  XCircleIcon,
  PanelLeftIcon,
  PlusIcon,
  Trash2Icon,
  AlertTriangleIcon,
  BotIcon,
  MessageSquareTextIcon,
} from "lucide-react";

type ToolItem = {
  name: string;
  status: "running" | "ok" | "error";
  summary?: string;
};

type PendingConfirm = {
  actionId: string;
  label: string;
  preview: unknown;
};

type LocalMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "done" | "streaming" | "thinking" | "error";
  tools: ToolItem[];
  pending?: PendingConfirm;
};

type ConversationGroup = { label: string; items: AiConversation[] };

function groupConversations(conversations: AiConversation[]): ConversationGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 864e5;

  const groups: ConversationGroup[] = [
    { label: "Hoje", items: [] },
    { label: "Últimos 7 dias", items: [] },
    { label: "Últimos 30 dias", items: [] },
    { label: "Anteriores", items: [] },
  ];

  for (const conv of conversations) {
    const ts = conv.updated_at
      ? new Date(conv.updated_at).getTime()
      : conv.created_at
        ? new Date(conv.created_at).getTime()
        : now.getTime();
    if (ts >= startOfToday) groups[0].items.push(conv);
    else if (ts >= startOfToday - 7 * day) groups[1].items.push(conv);
    else if (ts >= startOfToday - 30 * day) groups[2].items.push(conv);
    else groups[3].items.push(conv);
  }

  return groups.filter((g) => g.items.length > 0);
}

export function Chat({
  conversations: initialConversations,
  configured,
  userName,
}: {
  conversations: AiConversation[];
  configured: boolean;
  userName: string;
}) {
  const t = useT();

  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const resizeInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 176)}px`;
  }, []);

  useEffect(() => {
    resizeInput();
  }, [input, resizeInput]);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, []);

  useEffect(scrollToBottom, [messages, scrollToBottom]);

  const patchLastAssistant = useCallback((patch: Partial<LocalMessage>) => {
    setMessages((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = { ...last, ...patch };
      return next;
    });
  }, []);

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    setActiveId(null);
    setMessages([]);
    setError(null);
    setSidebarOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const loadConversation = useCallback(
    async (id: string) => {
      abortRef.current?.abort();
      setStreaming(false);
      setActiveId(id);
      setSidebarOpen(false);
      setLoadingHistory(true);
      setError(null);
      try {
        const rows = await fetchConversationMessages(id);
        const folded: LocalMessage[] = [];
        for (const row of rows) {
          if (row.role === "user") {
            folded.push({
              id: row.id,
              role: "user",
              content: row.content ?? "",
              status: "done",
              tools: [],
            });
          } else if (row.role === "assistant") {
            folded.push({
              id: row.id,
              role: "assistant",
              content: row.content ?? "",
              status: "done",
              tools: [],
            });
          }
        }
        setMessages(folded);
      } catch {
        setError("Não foi possível carregar a conversa.");
      } finally {
        setLoadingHistory(false);
      }
    },
    []
  );

  const handleEvent = useCallback(
    (event: StreamEvent) => {
      switch (event.type) {
        case "start":
          setStreaming(true);
          break;
        case "tool_start":
          patchLastAssistant({ status: "thinking" });
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant") {
              next[next.length - 1] = {
                ...last,
                tools: [...last.tools, { name: event.name, status: "running" }],
              };
            }
            return next;
          });
          break;
        case "tool_result":
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant") {
              const tools = last.tools.map((tool) =>
                tool.name === event.name
                  ? {
                      ...tool,
                      status:
                        event.result.status === "ok"
                          ? ("ok" as const)
                          : ("error" as const),
                      summary:
                        event.result.status === "ok"
                          ? (event.result as Extract<ToolExecutionResult, { status: "ok" }>).summary
                          : (event.result as Extract<ToolExecutionResult, { status: "error" | "not_found" }>).error,
                    }
                  : tool
              );
              next[next.length - 1] = { ...last, tools };
            }
            return next;
          });
          break;
        case "tool_confirm_required":
          patchLastAssistant({ status: "thinking" });
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant") {
              next[next.length - 1] = {
                ...last,
                pending: {
                  actionId: event.actionId,
                  label: event.label,
                  preview: event.preview,
                },
              };
            }
            return next;
          });
          break;
        case "text_delta": {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant") {
              next[next.length - 1] = {
                ...last,
                content: last.content + event.text,
                status: "streaming",
              };
            }
            return next;
          });
          break;
        }
        case "done":
          setStreaming(false);
          patchLastAssistant({ status: "done" });
          if (event.conversationId && !activeId) {
            setActiveId(event.conversationId);
            setConversations((prev) => [
              { id: event.conversationId, user_id: "", title: input.slice(0, 60) || "Nova conversa", created_at: "", updated_at: "" },
              ...prev,
            ]);
          }
          break;
        case "ratelimit":
          setStreaming(false);
          setError(event.message);
          break;
        case "error":
          setStreaming(false);
          patchLastAssistant({ status: "error" });
          setError(event.message);
          break;
        default:
          break;
      }
    },
    [activeId, input, patchLastAssistant]
  );

  const send = useCallback(
    async (raw?: string) => {
      const message = (raw ?? input).trim();
      if (!message || streaming) return;
      setInput("");
      setError(null);

      setMessages((prev) => [
        ...prev,
        {
          id: `u_${Date.now()}`,
          role: "user",
          content: message,
          status: "done",
          tools: [],
        },
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: "",
          status: "thinking",
          tools: [],
        },
      ]);

      setStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await sendAiMessage({
          message,
          conversationId: activeId,
          onEvent: handleEvent,
          signal: controller.signal,
        });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setStreaming(false);
        patchLastAssistant({ status: "error" });
        setError(err instanceof Error ? err.message : "Erro ao enviar mensagem.");
      } finally {
        abortRef.current = null;
      }
    },
    [input, streaming, activeId, handleEvent, patchLastAssistant]
  );

  const handleConfirm = useCallback(
    async (actionId: string, confirm: boolean) => {
      try {
        await confirmPendingAction(actionId, confirm);
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.pending?.actionId === actionId) {
            next[next.length - 1] = {
              ...last,
              pending: undefined,
              content:
                last.content +
                (confirm
                  ? "\n\n✓ Ação confirmada e executada."
                  : "\n\n✕ Ação cancelada."),
            };
          }
          return next;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao confirmar ação.");
      }
    },
    []
  );

  const handleDeleteConversation = useCallback(
    async (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      try {
        await deleteConversation(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeId === id) newChat();
      } catch {
        setError("Não foi possível excluir a conversa.");
      }
    },
    [activeId, newChat]
  );

  const previewSummary = (preview: unknown) => {
    try {
      return JSON.stringify(preview, null, 2).slice(0, 300);
    } catch {
      return "";
    }
  };

  const activeTitle = activeId
    ? conversations.find((c) => c.id === activeId)?.title || t.ai.title
    : t.ai.title;

  if (!configured) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="flex flex-col items-center gap-4 py-10">
            <BotIcon className="size-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t.ai.notConfigured}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden lg:flex-row">
      {/* Conversation sidebar (desktop) */}
      <aside className="hidden w-72 shrink-0 flex-col border-r bg-muted/30 lg:flex">
        <ConversationSidebar
          conversations={conversations}
          activeId={activeId}
          onNewChat={newChat}
          onSelect={loadConversation}
          onDelete={handleDeleteConversation}
        />
      </aside>

      {/* Conversation sidebar (mobile drawer) */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <ConversationSidebar
            conversations={conversations}
            activeId={activeId}
            onNewChat={newChat}
            onSelect={loadConversation}
            onDelete={handleDeleteConversation}
          />
        </SheetContent>
      </Sheet>

      {/* Main chat */}
      <div className="flex min-h-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* Header */}
        <header className="flex shrink-0 items-center gap-3 border-b bg-background/80 px-4 py-2.5 backdrop-blur-md">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir conversas"
          >
            <PanelLeftIcon className="size-5" />
          </Button>
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size={30} />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold">
                {activeTitle || t.ai.title}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {userName
                  ? `${t.dashboard.aiCardTitle} • ${userName}`
                  : t.dashboard.aiCardTitle}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto shrink-0"
            onClick={newChat}
          >
            <PlusIcon className="size-4" />
            <span className="hidden sm:inline">{t.ai.newChat}</span>
          </Button>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1" viewportRef={scrollRef}>
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
            {messages.length === 0 && !loadingHistory && (
              <div className="flex flex-col items-center gap-6 pt-8 text-center">
                <div className="flex size-16 items-center justify-center rounded-2xl border bg-gradient-to-b from-primary/10 to-transparent">
                  <SparklesIcon className="size-7 text-primary" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-semibold">{t.ai.greeting}</h2>
                  <p className="mx-auto max-w-md text-sm text-muted-foreground">
                    {t.dashboard.aiCardPlaceholder}
                  </p>
                </div>
              </div>
            )}

            {loadingHistory && (
              <div className="flex justify-center py-10">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}

            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onConfirm={handleConfirm}
                previewSummary={previewSummary}
              />
            ))}

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <AlertTriangleIcon className="size-4 shrink-0" />
                <span className="min-w-0 flex-1">{error}</span>
                <button onClick={() => setError(null)} className="text-xs underline">
                  {t.common.close}
                </button>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="shrink-0 border-t bg-background/80 p-3 backdrop-blur-md sm:p-4">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl border bg-card p-1.5 shadow-sm transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/30 sm:p-2">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  resizeInput();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={t.ai.placeholder}
                rows={1}
                className="max-h-44 min-h-11 resize-none overflow-y-auto border-0 bg-transparent px-3 py-2.5 text-base leading-relaxed focus-visible:ring-0 focus-visible:ring-offset-0 [field-sizing:normal]"
              />
              <Button
                size="icon"
                className="size-11 shrink-0 rounded-xl"
                onClick={() => send()}
                disabled={streaming || !input.trim()}
                aria-label={t.common.send}
              >
                {streaming ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <SendIcon className="size-4" />
                )}
              </Button>
            </div>
            <p className="mt-2 hidden text-center text-xs text-muted-foreground sm:block">
              {t.ai.thinking} • {t.settings.aiSuggestions}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConversationSidebar({
  conversations,
  activeId,
  onNewChat,
  onSelect,
  onDelete,
}: {
  conversations: AiConversation[];
  activeId: string | null;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
}) {
  const t = useT();
  const groups = groupConversations(conversations);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 px-4 py-4">
        <BrandMark size={30} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-heading text-sm font-semibold tracking-tight">
            Conversas
          </p>
          <p className="text-[11px] text-muted-foreground">Histórico do assistente</p>
        </div>
      </div>
      <Separator />
      <div className="p-3">
        <Button onClick={onNewChat} className="w-full" variant="default" size="sm">
          <PlusIcon className="size-4" />
          {t.ai.newChat}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-1 px-2 pb-4">
          {conversations.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
              <MessageSquareTextIcon className="size-6 text-muted-foreground/50" />
              <p className="text-xs text-muted-foreground">
                Suas conversas aparecerão aqui.
              </p>
            </div>
          )}
          {groups.map((group) => (
            <div key={group.label} className="pt-3 first:pt-0">
              <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((conv) => {
                  const active = conv.id === activeId;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => onSelect(conv.id)}
                      className={cn(
                        "group flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                        active
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {conv.title || "Nova conversa"}
                      </span>
                      <button
                        onClick={(e) => onDelete(e, conv.id)}
                        className="shrink-0 rounded p-1 text-muted-foreground/50 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label="Excluir conversa"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function MessageBubble({
  msg,
  onConfirm,
  previewSummary,
}: {
  msg: LocalMessage;
  onConfirm: (actionId: string, confirm: boolean) => void;
  previewSummary: (preview: unknown) => string;
}) {
  const t = useT();
  const isUser = msg.role === "user";

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      {!isUser && (
        <Avatar className="mt-0.5 size-8 shrink-0">
          <AvatarFallback className="brand-gradient text-white">
            <SparklesIcon className="size-4" />
          </AvatarFallback>
        </Avatar>
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col gap-2 sm:max-w-[75%]",
          isUser && "items-end"
        )}
      >
        {!isUser && (
          <span className="px-1 text-[11px] font-medium text-muted-foreground">
            Assistente
          </span>
        )}
        <div
          className={cn(
            "whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground"
              : "border bg-card text-card-foreground",
            msg.status === "error" && "border-destructive/40"
          )}
        >
          {msg.content || (
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Loader2Icon className="size-3.5 animate-spin" />
              {msg.status === "streaming" ? "" : t.ai.thinking}
            </span>
          )}

          {msg.tools.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {msg.tools.map((tool, i) => (
                <Badge
                  key={`${tool.name}-${i}`}
                  variant={
                    tool.status === "ok"
                      ? "default"
                      : tool.status === "error"
                        ? "destructive"
                        : "secondary"
                  }
                  className="gap-1 text-xs"
                >
                  {tool.status === "ok" ? (
                    <CheckCircle2Icon className="size-3" />
                  ) : tool.status === "error" ? (
                    <XCircleIcon className="size-3" />
                  ) : (
                    <Loader2Icon className="size-3 animate-spin" />
                  )}
                  {tool.summary ?? tool.name.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {msg.pending && (
          <Card className="w-full max-w-sm border-amber-300/60 bg-amber-50/50 dark:border-amber-600/40 dark:bg-amber-950/20">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-300">
                <AlertTriangleIcon className="size-4" />
                {t.ai.confirmTitle}
              </div>
              <p className="text-xs text-muted-foreground">
                {t.ai.confirmAction} — {msg.pending.label}
              </p>
              {previewSummary(msg.pending.preview) && (
                <pre className="max-h-32 overflow-auto rounded-lg bg-muted p-2 text-[11px] text-muted-foreground">
                  {previewSummary(msg.pending.preview)}
                </pre>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => onConfirm(msg.pending!.actionId, true)}
                >
                  {t.common.confirm}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onConfirm(msg.pending!.actionId, false)}
                >
                  {t.common.cancel}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
