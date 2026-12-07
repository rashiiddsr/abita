/**
 * Attendance time color vs. the shift schedule (difference in minutes; negative = earlier):
 * - Check-in: early = green · exactly at the start time = normal · late = yellow → red (full red at 60 minutes).
 * - Check-out: the reverse — leaving early = yellow → red (full red at 60 minutes early) · on time = normal ·
 *   leaving ≥ 30 minutes late = green.
 * Identical in admin/ and staff/ (src/lib/time-tone.ts).
 */
const FULL_RED_MIN = 60;
const LATER_GREEN_MIN = 30;
const YELLOW = "#C99400";

/** yellow (slightly) → red (FULL_RED_MIN minutes or more) */
const scale = (min: number) => `color-mix(in srgb, var(--color-bad) ${Math.round(Math.min(1, Math.max(0, min) / FULL_RED_MIN) * 100)}%, ${YELLOW})`;

/** Check-in time color; undefined = normal text color. */
export function inTimeColor(diff: number | null | undefined): string | undefined {
  if (diff == null) return undefined;
  if (diff < 0) return "var(--color-ok)";
  if (diff === 0) return undefined;
  return scale(diff);
}

/** Check-out time color; undefined = normal text color. */
export function outTimeColor(diff: number | null | undefined): string | undefined {
  if (diff == null) return undefined;
  if (diff < 0) return scale(-diff);
  if (diff >= LATER_GREEN_MIN) return "var(--color-ok)";
  return undefined;
}

/** "+12 mnt" / "−5 mnt" for the small note beside the time (null when exactly 0 / missing). */
export function diffLabel(diff: number | null | undefined): string | null {
  if (diff == null || diff === 0) return null;
  const a = Math.abs(diff);
  const v = a >= 60 ? `${Math.floor(a / 60)} j ${a % 60 ? `${a % 60} m` : ""}`.trim() : `${a} mnt`;
  return `${diff > 0 ? "+" : "−"}${v}`;
}

/** Minutes between an ISO time and the schedule (work date + time; overnight shift: end time = next day). */
export function diffFromShift(atIso: string | null | undefined, date: string, startTime: string, endTime: string, edge: "start" | "end"): number | null {
  if (!atIso) return null;
  const hm = (t: string) => t.slice(0, 5);
  const next = (d: string) => {
    const x = new Date(`${d}T00:00:00Z`);
    x.setUTCDate(x.getUTCDate() + 1);
    return x.toISOString().slice(0, 10);
  };
  const day = edge === "end" && hm(endTime) <= hm(startTime) ? next(date) : date;
  const base = Date.parse(`${day}T${hm(edge === "start" ? startTime : endTime)}:00+07:00`);
  return Math.floor((Date.parse(atIso) - base) / 60_000);
}
