import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { addDays, getMonthGrid, monthKey, startOfDay, toDateInputValue } from "@/lib/date";
import { CalendarView } from "@/features/calendar/calendar-view";
import type { Event } from "@/types/database";

export const metadata: Metadata = { title: "Calendário" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; d?: string; new?: string }>;
}) {
  const { m, d, new: isNew } = await searchParams;
  const locale = await getLocale();
  const user = await getCurrentUser();

  const now = new Date();
  const monthParam = m && /^\d{4}-\d{2}$/.test(m) ? m : monthKey(now);
  const [year, month] = monthParam.split("-").map(Number);
  const monthDate = new Date(year, month - 1, 1);
  const today = startOfDay(now);
  const selectedDay =
    d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : toDateInputValue(today);

  const grid = getMonthGrid(monthDate);
  const gridStart = grid[0];
  const gridEnd = addDays(grid[grid.length - 1], 1);

  let events: Event[] = [];
  const supabase = await createClient();
  if (supabase && user) {
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("user_id", user.id)
      .gte("start_at", gridStart.toISOString())
      .lt("start_at", gridEnd.toISOString())
      .order("start_at");
    events = (data ?? []) as Event[];
  }

  return (
    <CalendarView
      month={monthDate}
      monthParam={monthParam}
      selectedDay={selectedDay}
      events={events}
      initialNew={isNew === "1"}
      locale={locale}
    />
  );
}
