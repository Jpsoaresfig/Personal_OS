import { createClient } from "@/lib/supabase/server";
import type { AiMemory } from "@/types/database";

type MemoryType = AiMemory["type"];

export class MemoryService {
  constructor(private userId: string) {}

  async list(): Promise<AiMemory[]> {
    const supabase = await createClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("ai_memory")
      .select("*")
      .eq("user_id", this.userId)
      .order("importance", { ascending: false });
    return (data ?? []) as AiMemory[];
  }

  async get(key: string, type: MemoryType = "fact"): Promise<AiMemory | null> {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("ai_memory")
      .select("*")
      .eq("user_id", this.userId)
      .eq("type", type)
      .eq("key", key)
      .maybeSingle();
    return (data as AiMemory | null) ?? null;
  }

  async set(
    key: string,
    value: string,
    options?: {
      type?: MemoryType;
      source?: string;
      importance?: number;
    }
  ) {
    const supabase = await createClient();
    if (!supabase) return;
    await supabase.from("ai_memory").upsert(
      {
        user_id: this.userId,
        type: options?.type ?? "fact",
        key,
        value,
        source: options?.source ?? "ai",
        importance: options?.importance ?? 1,
      },
      { onConflict: "user_id,type,key" }
    );
  }

  async delete(key: string, type: MemoryType = "fact") {
    const supabase = await createClient();
    if (!supabase) return;
    await supabase
      .from("ai_memory")
      .delete()
      .eq("user_id", this.userId)
      .eq("type", type)
      .eq("key", key);
  }

  toContextString(memories: AiMemory[]): string {
    if (memories.length === 0) return "";
    const lines = memories
      .map((m) => {
        const icon = {
          preference: "Pref",
          fact: "Fato",
          context: "Ctx",
          goal: "Objetivo",
          habit: "Hábito",
        }[m.type];
        return `• [${icon}] ${m.key}: ${m.value}`;
      })
      .join("\n");
    return `MEMÓRIA PESSOAL:\n${lines}`;
  }
}
