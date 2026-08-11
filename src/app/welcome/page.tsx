import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/server";
import { OnboardingForm } from "@/features/settings/onboarding-form";
import { BrandMark } from "@/components/brand-logo";

export const metadata: Metadata = { title: "Boas-vindas" };

export default async function WelcomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const dict = await getDictionary();

  const supabase = await createClient();
  let needsOnboarding = true;
  if (supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("first_name")
      .eq("id", user.id)
      .maybeSingle();
    needsOnboarding = !data?.first_name;
  }

  if (!needsOnboarding) redirect("/dashboard");

  return (
    <div className="flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <BrandMark size={48} />
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {dict.onboarding.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {dict.onboarding.subtitle}
          </p>
        </div>
        <OnboardingForm />
      </div>
    </div>
  );
}
