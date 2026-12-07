/**
 * Forgot password = a NEW password is emailed, processed through a queue (password_resets table):
 *   pw_q    waiting to be sent        pw_run  being processed (atomic claim, never sent twice)
 *   pw      sent & valid              pw_fail failed to send MAX_SEND_ATTEMPTS times (HR Admin is notified)
 * token_hash stores the encrypted password (AES-256-GCM, key derived from JWT_SECRET) so repeat requests within
 * RESEND_WINDOW_H hours send the SAME password. The emailed password is an additional TEMPORARY password:
 * the old password stays valid (someone else pressing "Lupa kata sandi" can't lock out / sign out the account).
 * When the user signs in with the temporary password (useTemporaryPassword), it becomes the account password,
 * other sessions are signed out, and the user must create their own password (must_change_password).
 * Rows are deactivated (used_at) when the user changes their password or an admin resets it.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";
import { hashPassword } from "../core/auth";
import { settings } from "../core/config";
import { db, schema } from "../db";
import type { User } from "../db/schema";
import { log } from "../common/logger";
import { forgotPasswordEmail, generatePassword, trySend } from "./mailer";
import { notifyRole } from "./services";

const { passwordResets, users } = schema;
export const RESEND_WINDOW_H = 24;
const MAX_SEND_ATTEMPTS = 3;
const ACTIVE = ["pw_q", "pw_run", "pw"];

// ------------------------------------------------------------------ encryption (token_hash varchar(64): iv 12 + tag 16 + text <= 20 bytes)
const key = () => createHash("sha256").update(`${settings.JWT_SECRET}:password-reset`).digest();
function seal(text: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
function open(sealed: string): string {
  const raw = Buffer.from(sealed, "base64url");
  const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}

/**
 * Queue sending a new password. If a new password not yet replaced by the user exists from the last
 * RESEND_WINDOW_H hours, the same password is resent.
 */
export async function requestNewPassword(user: Pick<User, "id">) {
  const since = new Date(Date.now() - RESEND_WINDOW_H * 3600_000);
  const [cur] = await db()
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.userId, user.id), inArray(passwordResets.kind, ACTIVE), isNull(passwordResets.usedAt), gt(passwordResets.createdAt, since)))
    .orderBy(desc(passwordResets.id))
    .limit(1);
  if (cur) {
    if (cur.kind === "pw") await db().update(passwordResets).set({ kind: "pw_q", attempts: 0 }).where(eq(passwordResets.id, cur.id));
    return; // pw_q / pw_run: already queued
  }
  await db()
    .insert(passwordResets)
    .values({ userId: user.id, tokenHash: seal(generatePassword()), kind: "pw_q", attempts: 0, expiresAt: new Date(Date.now() + RESEND_WINDOW_H * 3600_000) });
}

/** Send everything queued. Called right after a request and by cron every minute (retries failures). */
export async function processPasswordQueue(): Promise<number> {
  const pending = await db().select().from(passwordResets).where(eq(passwordResets.kind, "pw_q")).orderBy(asc(passwordResets.id)).limit(50);
  let sent = 0;
  for (const row of pending) {
    const [res] = await db()
      .update(passwordResets)
      .set({ kind: "pw_run" })
      .where(and(eq(passwordResets.id, row.id), eq(passwordResets.kind, "pw_q")));
    if (!res.affectedRows) continue; // claimed by another process
    const [user] = await db().select().from(users).where(eq(users.id, row.userId));
    if (!user || user.isActive === false || !user.email || row.usedAt) {
      await db().update(passwordResets).set({ kind: "pw_fail", usedAt: new Date() }).where(eq(passwordResets.id, row.id));
      continue;
    }
    const password = open(row.tokenHash);
    const login = user.role === "staff" ? `${user.email} / NIK ${user.employeeCode}` : user.email;
    const err = await trySend(user.email, ...forgotPasswordEmail(user.name, login, password));
    if (!err) {
      // account password not changed yet: valid as a temporary password until used to sign in / expired
      await db().update(passwordResets).set({ kind: "pw" }).where(eq(passwordResets.id, row.id));
      sent++;
      continue;
    }
    const attempts = (row.attempts ?? 0) + 1;
    if (attempts >= MAX_SEND_ATTEMPTS) {
      await db().update(passwordResets).set({ kind: "pw_fail", attempts, usedAt: new Date() }).where(eq(passwordResets.id, row.id));
      await notifyRole("admin", "system", "Kata sandi baru gagal dikirim", `${user.name}: ${err}`, "/settings?sec=smtp");
      log("warn", "mail", "New password not delivered", { user: user.id, attempts });
    } else await db().update(passwordResets).set({ kind: "pw_q", attempts }).where(eq(passwordResets.id, row.id));
  }
  return sent;
}

/**
 * Sign in with the temporary password from the email: if it matches, it becomes the account password (must be changed),
 * the request is closed, and sessions on other devices are signed out. true if used.
 */
export async function useTemporaryPassword(user: Pick<User, "id">, password: string): Promise<boolean> {
  const rows = await db()
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.userId, user.id), inArray(passwordResets.kind, ACTIVE), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .orderBy(desc(passwordResets.id))
    .limit(3);
  const given = Buffer.from(password, "utf8");
  const hit = rows.find((r) => {
    try {
      const temp = Buffer.from(open(r.tokenHash), "utf8");
      return temp.length === given.length && timingSafeEqual(temp, given);
    } catch {
      return false;
    }
  });
  if (!hit) return false;
  await db()
    .update(users)
    .set({ passwordHash: await hashPassword(password), mustChangePassword: true, sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, user.id));
  await closePasswordRequests(user.id);
  return true;
}

/** Password changed by the user / reset by an admin: the forgot-password password is no longer resent. */
export async function closePasswordRequests(userId: number) {
  await db()
    .update(passwordResets)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResets.userId, userId), inArray(passwordResets.kind, ACTIVE), isNull(passwordResets.usedAt)));
}

/** Recover stuck queue items (process died mid-send): pw_run > 10 minutes goes back to the queue. */
export async function requeueStuck() {
  await db()
    .update(passwordResets)
    .set({ kind: "pw_q" })
    .where(and(eq(passwordResets.kind, "pw_run"), lt(passwordResets.createdAt, new Date(Date.now() - 10 * 60_000))));
}
