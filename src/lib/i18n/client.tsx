"use client";

import { createContext, useContext, useMemo } from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries/pt-BR";
import { LOCALE_PT, type SupportedLocale } from "@/lib/i18n/config";

type I18nContextValue = {
  locale: SupportedLocale;
  dict: Dictionary;
  t: Dictionary;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  dict,
  children,
}: {
  locale: SupportedLocale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ locale, dict, t: dict }), [locale, dict]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}

export function useLocale(): SupportedLocale {
  return useI18n().locale;
}

export function useT(): Dictionary {
  return useI18n().t;
}

export function getIntlLocale(locale: SupportedLocale) {
  return locale === LOCALE_PT ? "pt-BR" : "en";
}
