"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { completeOnboarding } from "@/features/settings/actions";

const TIMEZONES = [
  "America/Sao_Paulo",
  "Europe/Madrid",
  "Europe/Lisbon",
  "Europe/London",
  "America/New_York",
  "Europe/Paris",
  "Europe/Berlin",
];

const CURRENCIES = ["EUR", "BRL", "USD", "GBP", "CHF"];

const schema = z.object({
  firstName: z.string().min(1),
  city: z.string().optional(),
  currency: z.string().min(1),
  timezone: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function OnboardingForm() {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enabledModules, setEnabledModules] = useState<string[]>([
    "studies",
    "shopping",
    "trips",
  ]);

  const modules = [
    {
      value: "studies",
      label: t.onboarding.modulesStudies,
      description: t.onboarding.modulesStudiesDesc,
    },
    {
      value: "shopping",
      label: t.onboarding.modulesShopping,
      description: t.onboarding.modulesShoppingDesc,
    },
    {
      value: "trips",
      label: t.onboarding.modulesTrips,
      description: t.onboarding.modulesTripsDesc,
    },
  ];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      city: "",
      currency: "EUR",
      timezone: "Europe/Madrid",
    },
  });

  const toggleModule = (value: string) => {
    setEnabledModules((prev) =>
      prev.includes(value)
        ? prev.filter((m) => m !== value)
        : [...prev, value]
    );
  };

  const onSubmit = async (values: FormValues) => {
    setError(null);
    const result = await completeOnboarding({ ...values, enabledModules });
    if (result.ok) {
      router.refresh();
      router.push("/dashboard");
    } else {
      setError(t.errors.failedToSave);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="space-y-2">
        <Label>{t.onboarding.firstName}</Label>
        <Input autoFocus {...form.register("firstName")} />
      </div>

      <div className="space-y-2">
        <Label>{t.onboarding.city}</Label>
        <Input placeholder="Madrid" {...form.register("city")} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>{t.onboarding.currency}</Label>
          <Select
            // eslint-disable-next-line react-hooks/incompatible-library -- react-hook-form's watch cannot be memoized safely
            value={form.watch("currency")}
            onValueChange={(v) => form.setValue("currency", v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t.onboarding.timezone}</Label>
          <Select
            value={form.watch("timezone")}
            onValueChange={(v) => form.setValue("timezone", v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => (
                <SelectItem key={tz} value={tz}>
                  {tz.replace("_", " ").split("/")[1]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t.onboarding.modulesTitle}</Label>
        <p className="text-sm text-muted-foreground">{t.onboarding.modulesSubtitle}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {modules.map((m) => {
            const checked = enabledModules.includes(m.value);
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => toggleModule(m.value)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors",
                  checked
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{m.label}</span>
                  {checked && <CheckIcon className="size-4 text-primary" />}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{m.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? (
          <>
            <Loader2Icon className="animate-spin" />
            {t.onboarding.start}
          </>
        ) : (
          t.onboarding.start
        )}
      </Button>
    </form>
  );
}
