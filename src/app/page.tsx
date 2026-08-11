import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-logo";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { ArrowRightIcon, SparklesIcon } from "lucide-react";

export default async function Home() {
  if (!isSupabaseConfigured) redirect("/setup");
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const dict = await getDictionary();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            "radial-gradient(circle at 15% 10%, oklch(0.72 0.135 277.6) 0%, transparent 35%), radial-gradient(circle at 85% 20%, oklch(0.62 0.16 300) 0%, transparent 40%), radial-gradient(circle at 50% 100%, oklch(0.55 0.19 277.6) 0%, transparent 45%)",
        }}
      />
      <header className="relative z-10 flex items-center justify-between px-6 py-5 lg:px-12">
        <div className="flex items-center gap-2.5">
          <BrandMark size={32} />
          <span className="font-heading text-base font-semibold tracking-tight">
            {dict.brand.name}
          </span>
        </div>
        <Link
          href="/login"
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          {dict.auth.signIn}
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <SparklesIcon className="size-3.5 text-primary" />
          {dict.brand.tagline}
        </div>
        <h1 className="font-heading max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight text-balance lg:text-7xl">
          {dict.landing.heroTitle}
          <br />
          <span className="brand-gradient-text">
            {dict.landing.heroTitleAccent}
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground text-balance">
          {dict.landing.heroSubtitle}
        </p>
        <div className="mt-10 flex items-center gap-3">
          <Link
            href="/signup"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-transform hover:scale-[1.02]"
          >
            {dict.landing.getStarted}
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <div className="mt-16 grid max-w-3xl grid-cols-2 gap-2 text-left sm:grid-cols-4">
          {dict.landing.features.map((feature) => (
            <div
              key={feature}
              className="rounded-xl border bg-card px-4 py-3 text-sm backdrop-blur-sm"
            >
              {feature}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
