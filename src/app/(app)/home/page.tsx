import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { HomeView } from "@/features/home/home-view";
import type { HomeTask, MaintenanceItem, Bill } from "@/types/database";

export const metadata: Metadata = { title: "Casa" };

export default async function HomePage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let homeTasks: HomeTask[] = [];
  let maintenance: MaintenanceItem[] = [];
  let bills: Bill[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const [tasksRes, maintenanceRes, billsRes] = await Promise.all([
      supabase
        .from("home_tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("maintenance_items")
        .select("*")
        .eq("user_id", user.id)
        .order("next_due", { ascending: true })
        .limit(100),
      supabase
        .from("bills")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .order("due_date")
        .limit(50),
    ]);

    homeTasks = (tasksRes.data ?? []) as HomeTask[];
    maintenance = (maintenanceRes.data ?? []) as MaintenanceItem[];
    bills = (billsRes.data ?? []) as Bill[];
  }

  return (
    <div>
      <PageHeader title={dict.nav.home} />
      <HomeView
        homeTasks={homeTasks}
        maintenance={maintenance}
        bills={bills}
        locale={locale}
      />
    </div>
  );
}