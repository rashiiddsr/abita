/** Passwords (bcrypt, compatible with the old Python hashes), JWT tokens, role guards. */
import jwt from "jsonwebtoken";
import { settings } from "./config";
import type { User } from "../db/schema";
import { HttpError } from "./http";
import { bcryptCompare, bcryptHash } from "./password";

export const COOKIE_NAME = "abita_session";
export const MANAGER_ROLES = ["admin", "unit_head"] as const;
export const PASSWORD_GATE_ALLOW = new Set(["/me", "/me/password", "/auth/logout", "/config"]);

export const hashPassword = (pw: string) => bcryptHash(pw);

/** Comparison hash for nonexistent accounts: login takes equally long, so whether an email/NIK exists does not leak. */
const DUMMY_HASH = "$2b$12$D4a/FpVAqfbRHtXshEUQmedUvDbEzvd2m.gKsBg.nwKz1liHFnvxC";

export async function verifyPassword(pw: string, hashed: string | null | undefined): Promise<boolean> {
  const real = !!hashed && hashed.startsWith("$2");
  try {
    const ok = await bcryptCompare(pw, real ? hashed! : DUMMY_HASH);
    return real && ok;
  } catch {
    return false;
  }
}

/** Session token; `v` = users.session_version at sign-in (password change -> old tokens rejected). */
export function createToken(user: Pick<User, "id" | "role" | "sessionVersion">, hours: number = settings.JWT_TTL_HOURS, via: SessionVia = "password"): string {
  const claims = { role: user.role, v: user.sessionVersion ?? 0, ...(via === "google" ? { via } : {}) };
  return jwt.sign(claims, settings.JWT_SECRET, { algorithm: "HS256", subject: String(user.id), expiresIn: `${hours}h` });
}

/** How the current session was opened: password, or Sign in with Google (Google proved ownership of the email). */
export type SessionVia = "password" | "google";
const via = new WeakMap<object, SessionVia>();
/** Set during authentication. */
export const setSessionVia = (u: object, v: SessionVia) => via.set(u, v);
export const sessionVia = (u: object): SessionVia => via.get(u) ?? "password";

/** Claims of a valid token (user id + session version), or null when invalid / expired. */
export function tokenClaims(token: string | null | undefined): { id: number; v: number; via: SessionVia } | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, settings.JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    const id = Number(payload.sub);
    return Number.isInteger(id) ? { id, v: Number(payload.v ?? 0), via: payload.via === "google" ? "google" : "password" } : null;
  } catch {
    return null;
  }
}

/** User id from the token, or null when invalid / expired. */
export const tokenUserId = (token: string | null | undefined): number | null => tokenClaims(token)?.id ?? null;

// ------------------------------------------------------------------ unit scope

type Scoped = Pick<User, "role" | "unit">;
const led = new WeakMap<object, string[]>();

/** Filled during authentication: the units a Unit Head leads, main unit (User.unit) first. */
export const setLedUnits = (u: object, names: string[]) => led.set(u, names);

/** Units in the account's scope: null = all (HR Admin); Unit Head = the units they lead; staff = their unit. */
export function scopeUnits(u: Scoped): string[] | null {
  if (u.role === "admin") return null;
  return led.get(u) ?? (u.unit ? [u.unit] : []);
}

/** Unit of the data shown: HR Admin = selected unit (empty/'all' = all); Unit Head = the selected unit if theirs, otherwise their first unit. */
export function activeUnit(me: Scoped, requested?: string | null): string | null {
  const units = scopeUnits(me);
  if (units === null) return !requested || requested === "all" ? null : requested;
  if (requested && units.includes(requested)) return requested;
  return units[0] ?? "__none__";
}

/**
 * Unit filter for the data shown: null = all units (HR Admin with no selection), otherwise a list of units.
 * Unit Head: the selected unit if theirs, otherwise ALL units they lead ("Semua unit" (All units) in the sidebar).
 */
export function unitFilter(me: Scoped, requested?: string | null): string[] | null {
  const units = scopeUnits(me);
  const r = requested && requested !== "all" ? requested : null;
  if (units === null) return r ? [r] : null;
  if (r && units.includes(r)) return [r];
  return units.length ? units : ["__none__"];
}

/** The Unit Head's unit for actions that need exactly one unit (building schedules, adding staff). */
export function ownUnit(me: Scoped, requested?: string | null): string {
  const units = scopeUnits(me) ?? [];
  if (!units.length) throw new HttpError(422, "Akun Anda belum ditugaskan ke unit.");
  if (requested && !units.includes(requested)) throw new HttpError(403, "Unit ini bukan unit Anda.");
  return requested || units[0];
}

/** Whether the target unit is in the account's scope (HR Admin: always). */
export const inScope = (me: Scoped, unit: string | null | undefined) => {
  const units = scopeUnits(me);
  return units === null || (!!unit && units.includes(unit));
};

export function ensureScope<T extends Pick<User, "unit">>(me: Scoped, target: T | null | undefined): T {
  if (!target) throw new HttpError(404, "Pengguna tidak ditemukan.");
  if (!inScope(me, target.unit)) throw new HttpError(403, "Karyawan ini bukan dari unit Anda.");
  return target;
}

export const ROLE_MSG = {
  manager: "Hanya pengguna dasbor yang boleh mengakses.",
  monitor: "Menu ini untuk Admin SDM dan Kepala Unit.",
  hr: "Hanya Admin SDM yang boleh mengubah pengaturan ini.",
  head: "Hanya Kepala Unit yang boleh mengubah jadwal unitnya.",
};
