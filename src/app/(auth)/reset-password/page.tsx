import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Definir nova senha" };

export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured) redirect("/setup");

  return <ResetPasswordForm />;
}
