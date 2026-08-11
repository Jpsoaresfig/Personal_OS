import { createBrowserClient } from "@supabase/ssr";

import env from "@/lib/env";

export function createClient() {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment."
    );
  }
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
