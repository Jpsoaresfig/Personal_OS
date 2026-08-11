import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { SettingsView } from "@/features/settings/settings-view";
import type { Profile, UserPreferences } from "@/types/database";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const [dict] = await Promise.all([getDictionary()]);
  const user = await getCurrentUser();

  let profile: Profile | null = null;
  let preferences: UserPreferences | null = null;

  const supabase = await createClient();
  if (supabase && user) {
    const [profileRes, prefsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    profile = (profileRes.data as Profile | null) ?? null;
    preferences = (prefsRes.data as UserPreferences | null) ?? null;
  }

  return (
    <div>
      <PageHeader title={dict.nav.settings} />
      <SettingsView profile={profile} preferences={preferences} />
    </div>
  );
}