import type { Metadata } from "next";

import { BrandMark } from "@/components/brand-logo";
import { getDictionary } from "@/lib/i18n/server";
import { isAiConfigured, isSupabaseConfigured } from "@/lib/env";
import { CheckIcon, CircleIcon } from "lucide-react";

export const metadata: Metadata = { title: "Configuração" };

export default async function SetupPage() {
  const dict = await getDictionary();

  const status = [
    {
      label: dict.setup.supabaseStatus,
      configured: isSupabaseConfigured,
    },
    {
      label: dict.setup.aiStatus,
      configured: isAiConfigured,
    },
  ];

  return (
    <div className="flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <BrandMark size={48} />
          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              {dict.setup.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {dict.setup.description}
            </p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="mb-3 text-sm font-medium">{dict.setup.statusTitle}</p>
          <div className="space-y-2">
            {status.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between text-sm"
              >
                <span>{item.label}</span>
                <span
                  className={
                    item.configured
                      ? "inline-flex items-center gap-1.5 font-medium text-success"
                      : "inline-flex items-center gap-1.5 text-muted-foreground"
                  }
                >
                  {item.configured ? (
                    <CheckIcon className="size-4" />
                  ) : (
                    <CircleIcon className="size-4" />
                  )}
                  {item.configured
                    ? dict.setup.configured
                    : dict.setup.notConfigured}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {dict.setup.steps.join(" · ")}
          </p>
          <code className="block rounded-lg bg-muted px-3 py-2 text-xs">
            {dict.setup.envFile}
          </code>
        </div>
      </div>
    </div>
  );
}
