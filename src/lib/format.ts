import { LOCALE_PT, type SupportedLocale } from "@/lib/i18n/config";

export function toIntlLocale(locale: SupportedLocale) {
  return locale === LOCALE_PT ? "pt-BR" : "en-US";
}

export function formatCurrency(
  amount: number,
  currency: string,
  locale: SupportedLocale
) {
  try {
    return new Intl.NumberFormat(toIntlLocale(locale), {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatCompactCurrency(
  amount: number,
  currency: string,
  locale: SupportedLocale
) {
  try {
    return new Intl.NumberFormat(toIntlLocale(locale), {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
}

export function formatNumber(value: number, locale: SupportedLocale) {
  return new Intl.NumberFormat(toIntlLocale(locale)).format(value);
}

export function formatDate(
  date: Date,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }
) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(date);
}

export function formatLongDate(
  date: Date,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  }
) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(date);
}

export function formatTime(date: Date, locale: SupportedLocale) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDateTime(date: Date, locale: SupportedLocale) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatMonthYear(date: Date, locale: SupportedLocale) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWeekdayShort(date: Date, locale: SupportedLocale) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    weekday: "short",
  }).format(date);
}

export function formatMonthShort(date: Date, locale: SupportedLocale) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    month: "short",
  }).format(date);
}

export function plural(
  count: number,
  singular: string,
  pluralForm: string,
  locale: SupportedLocale
) {
  const rule = new Intl.PluralRules(toIntlLocale(locale)).select(count);
  return rule === "one" ? singular : pluralForm;
}
