"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthResult =
  | { ok: true }
  | { ok: false; error: string };

export async function signInWithPassword(formData: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: "setup" };
  }
  const { error } = await supabase.auth.signInWithPassword(formData);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signUp(formData: {
  email: string;
  password: string;
  fullName: string;
}): Promise<AuthResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: "setup" };
  }
  const { error } = await supabase.auth.signUp({
    email: formData.email,
    password: formData.password,
    options: {
      data: {
        full_name: formData.fullName,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/dashboard`,
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resetPassword(formData: {
  email: string;
}): Promise<AuthResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: "setup" };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/reset-password`,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  if (!supabase) return;
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
