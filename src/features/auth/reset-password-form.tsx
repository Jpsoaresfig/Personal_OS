"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Loader2Icon } from "lucide-react";

const schema = z
  .object({
    password: z.string().min(6),
    confirmPassword: z.string().min(6),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwordsDontMatch",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

type Phase = "processing" | "ready" | "done" | "error";

export function ResetPasswordForm() {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasCode = Boolean(searchParams.get("code"));
  const [exchangeState, setExchangeState] = useState<
    "processing" | "ready" | "done" | "error"
  >("processing");
  const [error, setError] = useState<string | null>(null);
  const phase: Phase = hasCode ? exchangeState : "error";

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!hasCode) return;
    let cancelled = false;
    const supabase = createClient();
    supabase.auth
      .exchangeCodeForSession(searchParams.get("code") as string)
      .then(({ error: exchangeError }) => {
        if (cancelled) return;
        if (exchangeError) {
          setError(t.auth.invalidResetLink);
          setExchangeState("error");
        } else {
          setExchangeState("ready");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hasCode, searchParams, t]);

  const onSubmit = async (values: FormValues) => {
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({
      password: values.password,
    });
    if (updateError) {
      setError(t.errors.auth.generic);
      return;
    }
    setExchangeState("done");
  };

  if (phase === "processing") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {t.auth.signInSubmitting}
          </span>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">{error ?? t.auth.invalidResetLink}</Alert>
        <p className="text-center text-sm text-muted-foreground">
          <a href="/forgot-password" className="font-medium text-primary hover:underline">
            {t.auth.forgotPassword}
          </a>
        </p>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {t.auth.passwordUpdated}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t.auth.passwordUpdatedDesc}
          </p>
        </div>
        <Button
          type="button"
          className="w-full"
          size="lg"
          onClick={() => router.push("/login" as Route)}
        >
          {t.auth.signInLink}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {t.auth.setNewPassword}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t.auth.setNewPasswordDesc}
        </p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="space-y-2">
          <Label htmlFor="password">{t.auth.newPassword}</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...form.register("password")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{t.auth.confirmNewPassword}</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {t.auth.passwordsDontMatch}
            </p>
          )}
        </div>
        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2Icon className="animate-spin" />
              {t.auth.updatingPassword}
            </>
          ) : (
            t.auth.updatePassword
          )}
        </Button>
      </form>
    </div>
  );
}
