export const LOCALE_PT = "pt-BR" as const;
export const LOCALE_EN = "en" as const;

export const SUPPORTED_LOCALES = [LOCALE_PT, LOCALE_EN] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = LOCALE_PT;

export const LOCALE_COOKIE = "pos_locale";

export function isSupportedLocale(value: string | undefined): value is SupportedLocale {
  return SUPPORTED_LOCALES.includes(value as SupportedLocale);
}
