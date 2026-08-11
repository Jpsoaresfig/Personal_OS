import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/env";
import { Chat } from "@/features/ai/chat";
import type { AiConversation } from "@/types/database";

export const metadata: Metadata = { title: "Assistente" };

export default async function AiPage() {
  const user = await getCurrentUser();
  const configured = isAiConfigured;

  let conversations: AiConversation[] = [];
  let userName = "";

  if (user) {
    const supabase = await createClient();
    if (supabase) {
      const [convRes, profileRes] = await Promise.all([
        supabase
          .from("ai_conversations")
          .select("id, title, created_at, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(30),
        supabase
          .from("profiles")
          .select("first_name")
          .eq("id", user.id)
          .maybeSingle(),
      ]);
      conversations = (convRes.data ?? []) as AiConversation[];
      userName = profileRes.data?.first_name ?? "";
    }
  }

  return (
    <div className="-mt-5 -mb-24 h-[calc(100dvh-12rem)] lg:-mt-6 lg:-mb-24 lg:h-[calc(100dvh-4rem)]">
      <Chat
        conversations={conversations}
        configured={configured}
        userName={userName}
      />
    </div>
  );
}
