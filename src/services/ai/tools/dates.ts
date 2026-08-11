import { fromZonedTime } from "date-fns-tz";

/**
 * Interprets a naive ISO datetime string in the user's timezone and returns an
 * ISO-8601 UTC string for storage (timestamptz is UTC in Postgres).
 */
export function toUtc(value: string, timezone: string): string {
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value).toISOString();
  }
  return fromZonedTime(value, timezone).toISOString();
}

/**
 * Converts a stored UTC timestamp to a display datetime in the user's timezone.
 */
export function fromUtc(value: string, timezone: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
