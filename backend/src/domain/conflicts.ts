/**
 * Clashes between a staff member's records on the same date: attendance, leave/sick leave, shift swaps, and shifts that
 * have already started. A date may only have one state (present, leave/sick leave, or swapped), so every
 * request is checked when created, when decided, and when attendance is corrected.
 */
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { fmtD } from "../core/time";
import { db, schema, type DB } from "../db";
import type { LeaveRequest } from "../db/schema";
import { runningLock } from "./scheduling";

const { attendances, leaveRequests } = schema;
const ACTIVE = ["pending", "approved"];

/** Dates (sorted) in the range [start, end] that already have a check-in. */
export async function attendedDays(userId: number, start: string, end: string, q: DB = db()): Promise<string[]> {
  const rows = await q
    .select({ d: attendances.workDate })
    .from(attendances)
    .where(and(eq(attendances.userId, userId), eq(attendances.type, "in"), gte(attendances.workDate, start), lte(attendances.workDate, end)));
  return [...new Set(rows.map((r) => r.d))].sort();
}

/** Leave/sick leave request with status in `statuses` that covers date `day`. */
export async function leaveOn(userId: number, day: string, statuses: string[] = ACTIVE, q: DB = db()): Promise<LeaveRequest | null> {
  const [r] = await q
    .select()
    .from(leaveRequests)
    .where(and(eq(leaveRequests.userId, userId), inArray(leaveRequests.status, statuses), lte(leaveRequests.startDate, day), gte(leaveRequests.endDate, day)))
    .limit(1);
  return r ?? null;
}

const KIND = (k: string) => (k === "sakit" ? "sakit" : "izin");

/**
 * Reason the shift swap may not proceed, or null if safe. Checked per person per changed date:
 * already checked in, has leave/sick leave (pending/approved), or today's shift has already started.
 */
export async function swapConflict(
  a: { id: number; name: string },
  b: { id: number; name: string },
  d1: string,
  d2: string,
  aType: number,
  bType: number,
  now: Date = new Date(),
  q: DB = db(),
): Promise<string | null> {
  // [person, date, that person's new shift type on that date (null = their shift moves to the partner)]
  const cells: [typeof a, string, number | null][] =
    d1 === d2
      ? [
          [a, d1, bType],
          [b, d1, aType],
        ]
      : [
          [a, d1, null],
          [a, d2, bType],
          [b, d2, null],
          [b, d1, aType],
        ];
  for (const [u, day, newType] of cells) {
    if ((await attendedDays(u.id, day, day, q)).length) return `${u.name} sudah absen pada ${fmtD(day)}.`;
    const lv = await leaveOn(u.id, day, ACTIVE, q);
    if (lv) return `${u.name} punya pengajuan ${KIND(lv.kind)} pada ${fmtD(day)}.`;
    if (await runningLock(u.id, day, newType, now, q)) return `Shift ${u.name} pada ${fmtD(day)} sudah dimulai.`;
  }
  return null;
}
