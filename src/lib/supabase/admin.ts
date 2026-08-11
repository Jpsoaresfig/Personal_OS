import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import env, { isServiceConfigured } from "@/lib/env";

export function createAdminClient() {
  if (!isServiceConfigured || !env.supabaseUrl) {
    return null;
  }
  return createSupabaseClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
