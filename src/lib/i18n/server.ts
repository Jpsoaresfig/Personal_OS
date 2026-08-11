import { cookies } from "next/headers";

import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  LOCALE_COOKIE,
  type SupportedLocale,
} from "./config";
import { pt, type Dictionary } from "./dictionaries/pt-BR";
import { en } from "./dictionaries/en";

const dictionaries: Record<string, Dictionary> = { "pt-BR": pt, en };

export async function getLocale(): Promise<SupportedLocale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<Dictionary> {
  const locale = await getLocale();
  return dictionaries[locale] ?? pt;
}
