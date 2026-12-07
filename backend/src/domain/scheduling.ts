/**
 * "Scheduler"-style scheduling: schedule patterns, application with an effective date, locked dates, holidays.
 * - Locked dates: already have attendance or approved leave/sick leave -> not changed (skipped).
 * - Shifts already started: today, a shift whose start time has passed may not be replaced, deleted, or
 *   assigned last-minute (e.g. at 09:00 a Pagi 07:00 shift can't be assigned; a Siang shift still can) -> skipped.
 * - Applying an open-ended pattern: the start date must be after the last effective date; the old pattern ends the day before.
 * - Range with an end date (fillRange): only those dates are filled, the running pattern is unchanged
 *   (e.g. filling missed days).
 *   No end date = repeats forever; shifts are created incrementally (`extend`) when the schedule is opened.
 */
import { and, desc, eq, gt, gte, inArray, isNull, lte, or } from "drizzle-orm";
import { HttpError } from "../core/http";
import { addDays, diffDays, fmtDMY, lastDayOfMonth, maxDay, minDay, nextMonth, shiftWindow, today } from "../core/time";
import { db, schema, type DB } from "../db";
import type { User, UserPattern } from "../db/schema";

const { holidays: holidayT, attendances, leaveRequests, shiftAssignments, shiftTypes, userPatterns } = schema;

export const HORIZON_DAYS = 400;

export async function holidays(start: string, end: string, q: DB = db()): Promise<Map<string, string>> {
  const rows = await q.select().from(holidayT).where(and(gte(holidayT.date, start), lte(holidayT.date, end)));
  return new Map(rows.map((h) => [h.date, h.name]));
}

/** "uid|date" pairs that already have attendance or approved leave/sick leave. */
export async function protectedDates(userIds: number[], start: string, end: string, q: DB = db()): Promise<Set<string>> {
  const out = new Set<string>();
  if (!userIds.length) return out;
  const att = await q
    .select({ u: attendances.userId, d: attendances.workDate })
    .from(attendances)
    .where(and(inArray(attendances.userId, userIds), gte(attendances.workDate, start), lte(attendances.workDate, end)));
  for (const r of att) out.add(`${r.u}|${r.d}`);
  const lv = await q
    .select()
    .from(leaveRequests)
    .where(and(inArray(leaveRequests.userId, userIds), eq(leaveRequests.status, "approved"), lte(leaveRequests.startDate, end), gte(leaveRequests.endDate, start)));
  for (const l of lv) for (let d = maxDay(l.startDate, start); d <= minDay(l.endDate, end); d = addDays(d, 1)) out.add(`${l.userId}|${d}`);
  return out;
}

/** Set one schedule cell. true if changed. */
export async function setCell(userId: number, day: string, shiftTypeId: number | null, q: DB = db()): Promise<boolean> {
  const [cur] = await q.select().from(shiftAssignments).where(and(eq(shiftAssignments.userId, userId), eq(shiftAssignments.date, day)));
  if (shiftTypeId === null) {
    if (!cur) return false;
    await q.delete(shiftAssignments).where(eq(shiftAssignments.id, cur.id));
  } else if (!cur) {
    await q.insert(shiftAssignments).values({ userId, date: day, shiftTypeId });
  } else if (cur.shiftTypeId !== shiftTypeId) {
    await q.update(shiftAssignments).set({ shiftTypeId, updatedAt: new Date() }).where(eq(shiftAssignments.id, cur.id));
  } else return false;
  return true;
}

/**
 * Today: true if the current shift or the new shift (newTypeId) has already started -> the cell may not be changed.
 * Other dates: false (past dates are rejected elsewhere).
 */
export async function runningLock(userId: number, day: string, newTypeId: number | null, now: Date = new Date(), q: DB = db()): Promise<boolean> {
  if (day !== today()) return false;
  const started = (t: { startTime: string; endTime: string }) => shiftWindow(day, t.startTime, t.endTime)[0] <= now;
  const [cur] = await q
    .select({ startTime: shiftTypes.startTime, endTime: shiftTypes.endTime, id: shiftTypes.id })
    .from(shiftAssignments)
    .innerJoin(shiftTypes, eq(shiftTypes.id, shiftAssignments.shiftTypeId))
    .where(and(eq(shiftAssignments.userId, userId), eq(shiftAssignments.date, day)));
  if (cur && cur.id === newTypeId) return false; // unchanged
  if (cur && started(cur)) return true;
  if (newTypeId === null) return false;
  const [t] = await q.select().from(shiftTypes).where(eq(shiftTypes.id, newTypeId));
  return !!t && started(t);
}

/** Create shifts from the pattern up to `until` (starting after filled_until). [changed, skipped]. */
export async function materialize(up: UserPattern, until: string, locked?: Set<string>, q: DB = db()): Promise<[number, number]> {
  const seq = up.sequence?.length ? up.sequence : [null];
  const t = today();
  const start = maxDay(up.startDate, up.filledUntil ? addDays(up.filledUntil, 1) : up.startDate, t);
  const end = minDay(up.endDate ?? until, until, addDays(t, HORIZON_DAYS));
  if (end < start) return [0, 0];
  const hol = up.skipHolidays ? await holidays(start, end, q) : new Map<string, string>();
  const lock = locked ?? (await protectedDates([up.userId], start, end, q));
  let changed = 0,
    skipped = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (lock.has(`${up.userId}|${d}`)) {
      skipped++;
      continue;
    }
    const n = seq.length;
    const sid = hol.has(d) ? null : seq[((diffDays(d, up.startDate) % n) + n) % n];
    if (await runningLock(up.userId, d, sid ?? null, undefined, q)) {
      skipped++; // today's shift already started
      continue;
    }
    if (await setCell(up.userId, d, sid ?? null, q)) changed++;
  }
  await q.update(userPatterns).set({ filledUntil: end }).where(eq(userPatterns.id, up.id));
  up.filledUntil = end;
  return [changed, skipped];
}

/** Extend still-running patterns up to `until` (called when the schedule is opened). */
export async function extend(userIds: number[], until: string, q: DB = db()) {
  if (!userIds.length) return;
  const rows = await q
    .select()
    .from(userPatterns)
    .where(and(inArray(userPatterns.userId, userIds), or(isNull(userPatterns.endDate), isNull(userPatterns.filledUntil), gt(userPatterns.endDate, userPatterns.filledUntil))));
  for (const up of rows) {
    if (!up.filledUntil || up.filledUntil < minDay(up.endDate ?? until, until)) await materialize(up, until, undefined, q);
  }
}

/** Pattern in effect on date `on`, or the nearest upcoming pattern. */
export async function currentPattern(userId: number, on: string, q: DB = db()): Promise<UserPattern | null> {
  const rows = await q.select().from(userPatterns).where(eq(userPatterns.userId, userId)).orderBy(desc(userPatterns.startDate));
  for (const up of rows) if (up.startDate <= on && (!up.endDate || up.endDate >= on)) return up;
  const future = rows.filter((up) => up.startDate > on);
  return future.length ? future[future.length - 1] : null;
}

/**
 * Fill the range `start`–`end` with the shift sequence (repeated from `start`) without changing the running pattern.
 * Patterns not yet materialized up to `end` are extended first so this fill isn't overwritten later. [changed, skipped].
 */
export async function fillRange(users: User[], sequence: (number | null)[], start: string, end: string, skipHolidays: boolean, q: DB): Promise<[number, number]> {
  if (start < today()) throw new HttpError(422, "Tanggal mulai tidak boleh sebelum hari ini.");
  if (end < start) throw new HttpError(422, "Tanggal akhir harus setelah tanggal mulai.");
  if (diffDays(end, start) > 366) throw new HttpError(422, "Rentang paling panjang 1 tahun. Untuk jadwal terus-menerus pilih Tanpa akhir.");
  if (!sequence.length) throw new HttpError(422, "Isi minimal satu hari pada pola.");
  const valid = new Set((await q.select({ id: shiftTypes.id }).from(shiftTypes).where(eq(shiftTypes.active, true))).map((r) => r.id));
  if (sequence.some((x) => x !== null && !valid.has(x))) throw new HttpError(422, "Pola memuat jenis shift yang tidak aktif.");
  const ids = users.map((u) => u.id);
  await extend(ids, end, q);
  const hol = skipHolidays ? await holidays(start, end, q) : new Map<string, string>();
  const locked = await protectedDates(ids, start, end, q);
  const n = sequence.length;
  let changed = 0,
    skipped = 0;
  for (const u of users)
    for (let d = start; d <= end; d = addDays(d, 1)) {
      if (locked.has(`${u.id}|${d}`)) {
        skipped++;
        continue;
      }
      const sid = hol.has(d) ? null : sequence[diffDays(d, start) % n];
      if (await runningLock(u.id, d, sid ?? null, undefined, q)) {
        skipped++; // today's shift already started
        continue;
      }
      if (await setCell(u.id, d, sid ?? null, q)) changed++;
    }
  return [changed, skipped];
}

/** Apply a pattern to staff from `start`. The old pattern ends the day before; the old schedule from `start` is replaced. */
export async function assign(
  users: User[],
  name: string,
  patternId: number | null,
  sequence: (number | null)[],
  start: string,
  end: string | null,
  skipHolidays: boolean,
  actor: User,
  q: DB,
): Promise<[number, number]> {
  if (start < today()) throw new HttpError(422, "Tanggal mulai tidak boleh sebelum hari ini.");
  if (end !== null && end < start) throw new HttpError(422, "Tanggal akhir harus setelah tanggal mulai.");
  if (!sequence.length) throw new HttpError(422, "Isi minimal satu hari pada pola.");
  const valid = new Set((await q.select({ id: shiftTypes.id }).from(shiftTypes).where(eq(shiftTypes.active, true))).map((r) => r.id));
  if (sequence.some((x) => x !== null && !valid.has(x))) throw new HttpError(422, "Pola memuat jenis shift yang tidak aktif.");
  const late: string[] = [];
  for (const u of users) {
    const [last] = await q.select({ d: userPatterns.startDate }).from(userPatterns).where(eq(userPatterns.userId, u.id)).orderBy(desc(userPatterns.startDate)).limit(1);
    if (last && start <= last.d) late.push(`${u.name} (${fmtDMY(last.d)})`);
  }
  if (late.length)
    throw new HttpError(
      422,
      `Jadwal tanpa akhir harus mulai setelah tanggal efektif terakhir: ${late.join(", ")}. Untuk mengisi tanggal sebelumnya, pilih Berulang › Sampai tanggal.`,
    );
  // initial coverage: until the end of next month (or the end date); the rest is extended when opened
  let until = lastDayOfMonth(nextMonth(start));
  if (end !== null) until = minDay(until, end);
  const locked = await protectedDates(
    users.map((u) => u.id),
    start,
    until,
    q,
  );
  let changed = 0,
    skipped = 0;
  for (const u of users) {
    for (const prev of await q.select().from(userPatterns).where(eq(userPatterns.userId, u.id))) {
      if (!prev.endDate || prev.endDate >= start) {
        const oldUntil = prev.filledUntil;
        const set: Partial<UserPattern> = { endDate: addDays(start, -1) };
        if (oldUntil && oldUntil >= start) {
          // delete the old pattern's remaining shifts beyond the new pattern's coverage
          for (let d = start; d <= oldUntil; d = addDays(d, 1)) if (!locked.has(`${u.id}|${d}`) && d > until) await setCell(u.id, d, null, q);
          set.filledUntil = addDays(start, -1);
        }
        await q.update(userPatterns).set(set).where(eq(userPatterns.id, prev.id));
      }
    }
    const [ins] = await q
      .insert(userPatterns)
      .values({ userId: u.id, patternId, name, sequence: [...sequence], startDate: start, endDate: end, skipHolidays, createdById: actor.id })
      .$returningId();
    const [up] = await q.select().from(userPatterns).where(eq(userPatterns.id, ins.id));
    const [c, s] = await materialize(up, until, locked, q);
    changed += c;
    skipped += s;
  }
  return [changed, skipped];
}
