import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/features/shell/app-shell";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile, UserPreferences } from "@/types/database";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured) redirect("/setup");

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  let profile: Profile | null = null;
  let preferences: UserPreferences | null = null;

  if (supabase) {
    const [profileRes, prefsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("user_preferences")
        .select("enabled_modules")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    profile = (profileRes.data as Profile | null) ?? null;
    preferences = (prefsRes.data as UserPreferences | null) ?? null;
  }

  if (profile && !profile.first_name) {
    redirect("/welcome");
  }

  return (
    <AppShell profile={profile} enabledModules={preferences?.enabled_modules ?? ["shopping", "trips", "studies"]}>
      {children}
    </AppShell>
  );
}
