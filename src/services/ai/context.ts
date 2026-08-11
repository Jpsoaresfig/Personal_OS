import { createClient } from "@/lib/supabase/server";
import { MemoryService } from "@/services/ai/memory";
import type { AgentContextData } from "@/services/ai/types";
import type { Profile, UserPreferences } from "@/types/database";

export class ContextBuilder {
  constructor(private userId: string, private timezone: string) {}

  async build(): Promise<AgentContextData> {
    const supabase = await createClient();

    let profile: Profile | null = null;
    let preferences: UserPreferences | null = null;

    if (supabase) {
      const [p, prefs] = await Promise.all([
        supabase
          .from("profiles")
          .select("first_name, city, university, course, timezone, currency")
          .eq("id", this.userId)
          .maybeSingle(),
        supabase
          .from("user_preferences")
          .select("*")
          .eq("user_id", this.userId)
          .maybeSingle(),
      ]);
      profile = (p.data as Profile | null) ?? null;
      preferences = (prefs.data as UserPreferences | null) ?? null;
    }

    const memoryService = new MemoryService(this.userId);
    const memories = await memoryService.list();

    const today = await this.todayContext(supabase);

    return {
      user: {
        firstName: profile?.first_name || "você",
        city: profile?.city,
        university: profile?.university,
        course: profile?.course,
      },
      preferences: {
        timezone: profile?.timezone || "Europe/Madrid",
        currency: profile?.currency || "EUR",
        aiProactive: preferences?.ai_proactive ?? true,
        aiSuggestions: preferences?.ai_suggestions ?? true,
        financialAlerts: preferences?.financial_alerts ?? true,
        academicAlerts: preferences?.academic_alerts ?? true,
      },
      memory: memoryService.toContextString(memories)
        ? memories.map((m) => `[${m.type}] ${m.key}: ${m.value}`)
        : [],
      today,
    };
  }

  private async todayContext(supabase: Awaited<ReturnType<typeof createClient>>) {
    if (!supabase) {
      return { date: new Date().toISOString(), events: [], tasks: [], bills: [] };
    }

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const [events, tasks, bills] = await Promise.all([
      supabase
        .from("events")
        .select("title, start_at, end_at, all_day")
        .eq("user_id", this.userId)
        .gte("start_at", start.toISOString())
        .lt("start_at", end.toISOString())
        .order("start_at"),
      supabase
        .from("tasks")
        .select("title, due_at, status, priority")
        .eq("user_id", this.userId)
        .in("status", ["todo", "in_progress"])
        .order("due_at"),
      supabase
        .from("bills")
        .select("name, amount, currency, due_date, status")
        .eq("user_id", this.userId)
        .in("status", ["pending", "overdue"])
        .order("due_date"),
    ]);

    return {
      date: new Date().toISOString(),
      events: (events.data ?? []).map((e) => {
        const t = e.start_at
          ? new Date(e.start_at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "";
        return e.all_day ? `${e.title} (dia inteiro)` : `${t} ${e.title}`;
      }),
      tasks: (tasks.data ?? []).map((t) => {
        const due = t.due_at
          ? ` (prazo ${new Date(t.due_at).toLocaleDateString("pt-BR")})`
          : "";
        return `${t.title} [${t.priority}]${due}`;
      }),
      bills: (bills.data ?? []).map(
        (b) => `${b.name} ${b.amount} ${b.currency} (vence ${b.due_date})`
      ),
    };
  }
}
