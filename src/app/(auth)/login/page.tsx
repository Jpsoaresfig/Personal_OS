import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/login-form";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (!isSupabaseConfigured) redirect("/setup");
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return <LoginForm />;
}
