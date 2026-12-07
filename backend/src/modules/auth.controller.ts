import { Body, Controller, Get, HttpCode, Post, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { and, eq, gt, or, sql } from "drizzle-orm";
import type { Response } from "express";
import { z } from "zod";
import { AppConfig, ForgotIn, GoogleLoginIn, LoginIn, Me as MeSchema, Message, User as UserSchema } from "../shared";
import { COOKIE_NAME, createToken, sessionVia, verifyPassword, type SessionVia } from "../core/auth";
import { settings } from "../core/config";
import { verifyGoogleCredential } from "../core/google";
import { HttpError } from "../core/http";
import { guard, limiter, WINDOW_S } from "../core/ratelimit";
import { getSetting } from "../core/settings";
import { sessionCookie } from "../core/web";
import { db, schema } from "../db";
import type { User } from "../db/schema";
import { officeOut, userOut } from "../domain/out";
import { processPasswordQueue, requestNewPassword, useTemporaryPassword } from "../domain/password-reset";
import { audit, pendingCount, todayStatus, unreadCount } from "../domain/services";
import { scheduleReminder } from "../domain/swaps";
import { log } from "../common/logger";
import { ClientIp, Me, Public } from "../common/nest";
import { Returns } from "../common/swagger";

const { users, offices, auditLogs } = schema;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// the staff app & admin dashboard have separate sign-in pages: accounts of other roles can't sign in there
const STAFF = ["staff"] as const;
const MANAGERS = ["admin", "unit_head"] as const;
const ANY = ["staff", "admin", "unit_head"] as const;

const LOGIN_FAILS_PER_ACCOUNT = 10; // within 15 minutes
const LOGIN_FAILS_PER_IP = 300; // one IP may be shared by hundreds of staff (hospital Wi-Fi); per account stays 10
const RESET_REQUESTS_PER_IP = 60;
const RESET_PER_DAY = 3; // per account per 24 hours
const RESET_GAP_MS = 120_000; // gap between requests per account (2 minutes)

const byEmail = (email: string) => sql`lower(${users.email}) = ${email.toLowerCase()}`;

function loginGuard(ip: string, ident: string): [string, string] {
  const keys: [string, string] = [`login:acct:${ident.trim().toLowerCase()}`, `login:ip:${ip}`];
  guard(
    [
      [keys[0], LOGIN_FAILS_PER_ACCOUNT],
      [keys[1], LOGIN_FAILS_PER_IP],
    ],
    "percobaan masuk",
  );
  return keys;
}
const loginFailed = (keys: string[]) => keys.forEach((k) => limiter.hit(k, WINDOW_S));

/**
 * httpOnly session cookie. Staff app + "Ingat saya" (remember me): SESSION_REMEMBER_DAYS days (no sign-in every shift);
 * otherwise JWT_TTL_HOURS (dashboard), without "Ingat saya" = browser session cookie.
 */
export function setSession(res: Response, user: User, remember: boolean, staffApp = false, via: SessionVia = "password") {
  const hours = staffApp && remember ? settings.SESSION_REMEMBER_DAYS * 24 : settings.JWT_TTL_HOURS;
  res.cookie(COOKIE_NAME, createToken(user, hours, via), { ...sessionCookie(), maxAge: remember ? hours * 3600_000 : undefined });
}

/** Active account with this email for a given app (staff app only staff, dashboard only HR Admin / Unit Head). */
async function activeByEmail(identifier: string, roles: readonly string[]): Promise<User | null> {
  const email = identifier.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(422, "Masukkan email yang valid.");
  const [u] = await db().select().from(users).where(byEmail(email));
  return u && u.isActive !== false && u.email && roles.includes(u.role) ? u : null;
}

/** Per-account limit so forgot password can't be used for email spam: 2-minute gap, max 3 requests per 24 hours. */
async function requestLimit(user: User, now: Date): Promise<string | null> {
  const rows = await db()
    .select({ at: auditLogs.createdAt })
    .from(auditLogs)
    .where(and(eq(auditLogs.action, "password_forgot"), eq(auditLogs.targetId, user.id), gt(auditLogs.createdAt, new Date(now.getTime() - 24 * 3600_000))));
  if (rows.some((r) => now.getTime() - r.at.getTime() < RESET_GAP_MS)) return "Kata sandi baru saja diminta. Tunggu 2 menit sebelum meminta lagi.";
  if (rows.length >= RESET_PER_DAY) return "Batas 3 permintaan per 24 jam tercapai. Coba lagi besok atau hubungi Admin SDM.";
  return null;
}

@ApiTags("Auth")
@Controller()
export class AuthController {
  /** Public info for the sign-in screen (organization name, help contacts from HR Admin settings). */
  @Public()
  @Get("config")
  @Returns(AppConfig)
  async config() {
    return {
      org_name: settings.ORG_NAME,
      helpdesk_whatsapp: (await getSetting("helpdesk_whatsapp")) || settings.HELPDESK_WHATSAPP,
      helpdesk_email: (await getSetting("helpdesk_email")) || "",
      max_attachment_mb: settings.MAX_ATTACHMENT_MB,
      google_client_id: settings.GOOGLE_CLIENT_ID,
    };
  }

  /** Staff web app (/staff): email or NIK, session in an httpOnly cookie. */
  @Public()
  @Post("auth/app-login")
  @Returns(UserSchema)
  @HttpCode(200)
  async appLogin(@Body({ schema: LoginIn }) body: z.output<typeof LoginIn>, @ClientIp() ip: string, @Res({ passthrough: true }) res: Response) {
    const user = await this.check(body.employee_code, body.password, ip, false, STAFF);
    setSession(res, user, body.remember, true);
    return userOut(user);
  }

  /** Admin dashboard (/admin): email, session in an httpOnly cookie (not readable by JavaScript). */
  @Public()
  @Post("auth/web-login")
  @Returns(UserSchema)
  @HttpCode(200)
  async webLogin(@Body({ schema: LoginIn }) body: z.output<typeof LoginIn>, @ClientIp() ip: string, @Res({ passthrough: true }) res: Response) {
    const email = body.employee_code.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new HttpError(422, "Masukkan email yang valid.");
    const user = await this.check(email, body.password, ip, true, MANAGERS);
    setSession(res, user, body.remember);
    return userOut(user);
  }

  /** Staff app: Sign in with Google (the Google account email must match the staff account email). */
  @Public()
  @Post("auth/app-google-login")
  @Returns(UserSchema)
  @HttpCode(200)
  async appGoogleLogin(@Body({ schema: GoogleLoginIn }) body: z.output<typeof GoogleLoginIn>, @ClientIp() ip: string, @Res({ passthrough: true }) res: Response) {
    const user = await this.checkGoogle(body.credential, ip, STAFF);
    setSession(res, user, body.remember, true, "google");
    return userOut(user);
  }

  /** Dashboard: Sign in with Google (the Google account email must match the HR Admin / Unit Head email). */
  @Public()
  @Post("auth/google-login")
  @Returns(UserSchema)
  @HttpCode(200)
  async googleLogin(@Body({ schema: GoogleLoginIn }) body: z.output<typeof GoogleLoginIn>, @ClientIp() ip: string, @Res({ passthrough: true }) res: Response) {
    const user = await this.checkGoogle(body.credential, ip, MANAGERS);
    setSession(res, user, body.remember, false, "google");
    return userOut(user);
  }

  /**
   * Google account -> ABiTA account with the same email, for one app. Google already proved the person owns the
   * email, so naming an unregistered email does not leak anything. Failures count towards the same login limits.
   */
  private async checkGoogle(credential: string, ip: string, roles: readonly string[]): Promise<User> {
    const ipKey = `login:ip:${ip}`;
    guard([[ipKey, LOGIN_FAILS_PER_IP]], "percobaan masuk");
    let identity;
    try {
      identity = await verifyGoogleCredential(credential);
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) limiter.hit(ipKey, WINDOW_S);
      throw e;
    }
    const keys = loginGuard(ip, identity.email);
    const [user] = await db().select().from(users).where(byEmail(identity.email));
    if (!user || !roles.includes(user.role)) {
      loginFailed(keys);
      throw new HttpError(401, `Akun Google ${identity.email} tidak terdaftar ${roles.includes("staff") ? "sebagai karyawan" : "sebagai Admin SDM / Kepala Unit"} di ABiTA.`);
    }
    if (user.isActive === false) throw new HttpError(403, "Akun Anda tidak aktif. Hubungi admin.");
    limiter.reset(keys[0]);
    return user;
  }

  /**
   * Email/NIK + password for a given app. Accounts of other roles (e.g. an admin account in the staff app) are treated
   * exactly like a wrong password: same message, counted as a failed attempt, no leak of which accounts exist.
   */
  private async check(ident: string, password: string, ip: string, emailOnly: boolean, roles: readonly string[]): Promise<User> {
    const keys = loginGuard(ip, ident);
    const id = ident.trim();
    const [user] = await db()
      .select()
      .from(users)
      .where(emailOnly ? byEmail(id) : or(eq(users.employeeCode, id), byEmail(id)));
    // account password, or the temporary password from "Lupa kata sandi" (forgot password) (the old password stays valid until it is used)
    const ok = !!user && ((await verifyPassword(password, user.passwordHash)) || (roles.includes(user.role) && (await useTemporaryPassword(user, password))));
    if (!user || !ok || !roles.includes(user.role)) {
      loginFailed(keys);
      throw new HttpError(401, emailOnly ? "Email atau kata sandi salah." : "Email/NIK atau kata sandi salah.");
    }
    limiter.reset(keys[0]);
    if (user.isActive === false) throw new HttpError(403, "Akun Anda tidak aktif. Hubungi admin.");
    // temporary password was just used: reload (hash, must_change_password, session_version)
    const [fresh] = await db().select().from(users).where(eq(users.id, user.id));
    return fresh ?? user;
  }

  @Public()
  @Post("auth/logout")
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE_NAME, sessionCookie());
  }

  @Get("me")
  @Returns(MeSchema)
  async me(@Me() user: User) {
    if (user.role === "admin" || user.role === "unit_head") await scheduleReminder(user); // at most once a day
    // these parts are independent: run concurrently (hit every time the app opens, peaking at check-in time)
    const [offs, today, unread, pending] = await Promise.all([
      user.officeId ? db().select().from(offices).where(eq(offices.id, user.officeId)) : Promise.resolve([]),
      todayStatus(user),
      unreadCount(user.id),
      pendingCount(user.id),
    ]);
    return {
      user: userOut(user),
      face_enrolled: !!user.faceEmbedding,
      today,
      office: offs[0] ? officeOut(offs[0]) : null,
      unread_notifications: unread,
      pending_requests: pending,
      signed_in_with: sessionVia(user),
    };
  }

  /** Forgot password on the dashboard (HR Admin / Unit Head): a new password is emailed. */
  @Public()
  @Post("auth/forgot")
  @Returns(Message)
  @HttpCode(200)
  async forgot(@Body({ schema: ForgotIn }) body: z.output<typeof ForgotIn>, @ClientIp() ip: string) {
    return this.requestNewPassword(body.identifier, MANAGERS, ip);
  }

  /** Forgot password in the staff app: a new password is emailed. */
  @Public()
  @Post("auth/app-forgot")
  @Returns(Message)
  @HttpCode(200)
  async appForgot(@Body({ schema: ForgotIn }) body: z.output<typeof ForgotIn>, @ClientIp() ip: string) {
    return this.requestNewPassword(body.identifier, STAFF, ip);
  }

  /**
   * Unregistered emails are rejected (404) so no email is sent in vain. The request is queued; the email is sent
   * right away in the background, and cron retries failures every minute (modules/password-reset.job.ts).
   * Repeat requests within 24 hours send the same password.
   */
  private async requestNewPassword(identifier: string, roles: readonly string[], ip: string) {
    const key = `forgot:ip:${ip}`;
    guard([[key, RESET_REQUESTS_PER_IP]], "permintaan kata sandi baru");
    limiter.hit(key);
    const user = await activeByEmail(identifier, roles);
    if (!user) throw new HttpError(404, "Email tidak ditemukan.");
    const limited = await requestLimit(user, new Date());
    if (limited) throw new HttpError(429, limited);
    await audit(null, "password_forgot", "user", user.id);
    await requestNewPassword(user);
    void processPasswordQueue().catch((e) => log("error", "mail", `Password queue failed: ${(e as Error).message}`));
    return { message: "Kata sandi sementara sedang dikirim ke email Anda. Masuk dengan kata sandi itu, lalu buat kata sandi sendiri. Kata sandi lama tetap berlaku." };
  }
}
