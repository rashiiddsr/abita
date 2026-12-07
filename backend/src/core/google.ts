/**
 * Sign in with Google: verifies the ID token ("credential") that Google Identity Services gives the browser.
 * Checks the signature against Google's public certificates (cached per their Cache-Control max-age),
 * the audience (GOOGLE_CLIENT_ID), the issuer, the expiry and that Google verified the email address.
 */
import jwt from "jsonwebtoken";
import { settings } from "./config";
import { HttpError } from "./http";

const ISSUERS: [string, ...string[]] = ["accounts.google.com", "https://accounts.google.com"];

let certs: { keys: Record<string, string>; until: number } | null = null;

/** Google's signing certificates (kid -> PEM), refetched when the cache expires or a token names an unknown kid. */
async function signingKeys(kid: string): Promise<Record<string, string>> {
  if (certs && Date.now() < certs.until && certs.keys[kid]) return certs.keys;
  let res: Response;
  try {
    res = await fetch(settings.GOOGLE_CERTS_URL, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new HttpError(503, "Server Google tidak dapat dihubungi. Coba lagi, atau masuk dengan kata sandi.");
  }
  if (!res.ok) throw new HttpError(503, "Server Google tidak dapat dihubungi. Coba lagi, atau masuk dengan kata sandi.");
  const keys = (await res.json()) as Record<string, string>;
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get("cache-control") ?? "")?.[1] ?? 3600);
  certs = { keys, until: Date.now() + maxAge * 1000 };
  return keys;
}

export type GoogleIdentity = { email: string; name: string | null; sub: string };

/** Verified identity from a Google ID token; 401 when the token is invalid, expired, or for another app. */
export async function verifyGoogleCredential(credential: string): Promise<GoogleIdentity> {
  if (!settings.GOOGLE_CLIENT_ID) throw new HttpError(404, "Masuk dengan Google belum diaktifkan.");
  const decoded = jwt.decode(credential, { complete: true });
  const kid = decoded && typeof decoded === "object" ? decoded.header.kid : undefined;
  if (!kid) throw new HttpError(401, "Data masuk Google tidak valid. Coba lagi.");
  const pem = (await signingKeys(kid))[kid];
  if (!pem) throw new HttpError(401, "Data masuk Google tidak valid. Coba lagi.");
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(credential, pem, { algorithms: ["RS256"], audience: settings.GOOGLE_CLIENT_ID, issuer: ISSUERS }) as jwt.JwtPayload;
  } catch {
    throw new HttpError(401, "Data masuk Google tidak valid atau kedaluwarsa. Coba lagi.");
  }
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email || (payload.email_verified !== true && payload.email_verified !== "true")) throw new HttpError(401, "Email akun Google ini belum terverifikasi.");
  return { email, name: typeof payload.name === "string" ? payload.name : null, sub: String(payload.sub ?? "") };
}

/** Test hook: forget cached certificates. */
export const resetGoogleCerts = () => void (certs = null);
