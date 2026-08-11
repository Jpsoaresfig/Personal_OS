import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getToolByName } from "@/services/ai/tools";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: { actionId?: string; confirm?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const actionId = body.actionId?.trim();
  if (!actionId) {
    return NextResponse.json({ error: "actionId required" }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }

  const { data: pending, error: getError } = await supabase
    .from("pending_actions")
    .select("id, tool, args, status")
    .eq("id", actionId)
    .eq("user_id", user.id)
    .single();

  if (getError || !pending) {
    return NextResponse.json(
      { error: "Ação pendente não encontrada ou expirada." },
      { status: 404 }
    );
  }
  if (pending.status !== "pending") {
    return NextResponse.json({ error: "Ação já processada." }, { status: 400 });
  }

  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("timezone, currency")
    .eq("user_id", user.id)
    .maybeSingle();

  const ctx = {
    userId: user.id,
    timezone: prefs?.timezone ?? "Europe/Madrid",
    currency: prefs?.currency ?? "EUR",
    locale: "pt-BR",
  };

  if (body.confirm === false) {
    await supabase
      .from("pending_actions")
      .update({ status: "cancelled" })
      .eq("id", actionId);
    return NextResponse.json({ ok: true, cancelled: true });
  }

  const tool = getToolByName(pending.tool);
  if (!tool) {
    await supabase
      .from("pending_actions")
      .update({ status: "cancelled" })
      .eq("id", actionId);
    return NextResponse.json({ error: "Ferramenta não encontrada." }, { status: 500 });
  }

  const result = await tool.execute(ctx, (pending.args ?? {}) as Record<string, unknown>);

  await supabase
    .from("pending_actions")
    .update({ status: result.status === "ok" ? "confirmed" : "cancelled" })
    .eq("id", actionId);

  if (result.status === "ok") {
    return NextResponse.json({ ok: true, result });
  }
  return NextResponse.json({ ok: false, result }, { status: 422 });
}
