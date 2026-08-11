import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function requireAuth() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return null;
  return { supabase, user };
}
