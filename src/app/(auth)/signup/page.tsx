import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignUpForm } from "@/features/auth/signup-form";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignUpPage() {
  if (!isSupabaseConfigured) redirect("/setup");
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return <SignUpForm />;
}
