/**
 * Cross-origin access: frontend origins allowed to call the API with the session cookie
 * (CORS and Origin header checks on data-changing requests), plus the session cookie attributes.
 */
import type { CookieOptions } from "express";
import { settings } from "./config";

const originOf = (u: string) => {
  try {
    return new URL(u.trim()).origin;
  } catch {
    return null;
  }
};

/** Origins from PUBLIC_APP_URL and CORS_ORIGINS. */
export const WEB_ORIGINS = [...new Set([settings.PUBLIC_APP_URL, ...settings.CORS_ORIGINS.split(",")].map(originOf).filter((o): o is string => !!o))];

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** Origins allowed to use the API with credentials. Outside production, localhost is always allowed. */
export const allowedOrigin = (origin: string) => WEB_ORIGINS.includes(origin) || (settings.DEBUG && LOCAL.test(origin));

/** Session cookie attributes; used both to set and to clear the cookie. SameSite=None requires Secure. */
export function sessionCookie(): CookieOptions {
  const sameSite = settings.COOKIE_SAMESITE;
  return { httpOnly: true, sameSite, secure: sameSite === "none" || !settings.DEBUG, path: "/" };
}
