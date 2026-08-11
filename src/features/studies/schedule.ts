import type { ScheduleSlot } from "@/types/database";

export const WEEKDAY_LABELS = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
];

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export function parseSchedule(json: unknown): ScheduleSlot[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
    .map((s) => ({
      weekday: typeof s.weekday === "number" ? s.weekday : 0,
      start: typeof s.start === "string" ? s.start : "",
      end: typeof s.end === "string" ? s.end : "",
      room: typeof s.room === "string" ? s.room : null,
    }))
    .filter((s) => s.weekday >= 0 && s.weekday <= 6 && s.start && s.end)
    .sort((a, b) => a.start.localeCompare(b.start));
}
