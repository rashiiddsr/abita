/**
 * Configuration from the environment (.env / .env.local). Validated once at server start:
 * a bad value fails immediately with a clear message, not an odd error later on. See .env.example.
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// .env in the backend folder (.env.local overrides .env). System variables still win.
// backend folder: from src/core (tsx/dev) or dist/core (build), search upward for nest-cli.json
function apiDir(): string {
  for (let d = __dirname; d !== path.dirname(d); d = path.dirname(d)) if (fs.existsSync(path.join(d, "nest-cli.json"))) return d;
  return process.cwd();
}
const API_DIR = apiDir();
for (const f of [path.join(API_DIR, ".env.local"), path.join(API_DIR, ".env")]) {
  if (fs.existsSync(f)) dotenv.config({ path: f, quiet: true });
}
// The deployment package ships only .env.example; a new install must create .env first.
if (!process.env.DATABASE_URL && !fs.existsSync(path.join(API_DIR, ".env")) && fs.existsSync(path.join(API_DIR, ".env.example")) && process.env.NODE_ENV === "production") {
  throw new Error("Configuration file not found: copy .env.example to .env and set DATABASE_URL and PUBLIC_APP_URL.");
}

const bool = (d: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? d : ["1", "true", "yes", "on"].includes(v.toLowerCase())));
const num = (d: number) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v === "") return d;
      const n = Number(v);
      if (Number.isNaN(n)) ctx.addIssue({ code: "custom", message: `must be a number, got "${v}"` });
      return n;
    });
const str = (d: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? d : v));

const Env = z.object({
  // --- general ---
  DATABASE_URL: str("mysql://root:@127.0.0.1:3306/abita"),
  JWT_SECRET: str("ganti-dengan-string-acak-panjang"),
  JWT_TTL_HOURS: num(12),
  TZ_NAME: str("Asia/Jakarta"),
  API_PORT: num(3001),
  MODELS_DIR: str("models"),
  STORAGE_DIR: str("storage"),
  API_RATE_PER_MIN: num(300),
  // requests without a session are limited per IP; the limit is loose because many devices can share one IP (NAT)
  API_RATE_PER_MIN_IP: num(1200),
  DB_POOL_SIZE: num(10), // MySQL connections per process; match the host's max_user_connections
  API_DOCS: bool(false), // enable Swagger (/api/docs) in production; always on outside production
  SESSION_REMEMBER_DAYS: num(30), // staff app session lifetime with "Ingat saya" (Remember me) checked (days)
  FACE_SUBMIT_PER_MIN: num(10),
  TRUSTED_PROXIES: str(""),
  // --- sessions & location ---
  SESSION_TTL_SECONDS: num(90),
  MAX_GPS_ACCURACY_M: num(0), // 0 = low accuracy is not rejected
  REJECT_MOCK_LOCATION: bool(true),
  GPS_ACCURACY_ALLOWANCE_MAX_M: num(100),
  DEFAULT_RADIUS_M: num(100),
  // --- shifts & requests ---
  MAX_ATTACHMENT_MB: num(8),
  // --- documents ---
  MAX_DOCUMENT_MB: num(10), // per file (Dokumen (Documents) menu); max 10 files per upload
  // --- app identity ---
  ORG_NAME: str("RS Awal Bros Botania"),
  PUBLIC_APP_URL: str("http://localhost:3000"), // frontend URL: email links and the main CORS origin
  // --- cross-origin access ---
  CORS_ORIGINS: str(""), // extra allowed origins, comma-separated
  // lax: frontend and API on the same parent domain; none: different domains (requires HTTPS)
  COOKIE_SAMESITE: z
    .string()
    .optional()
    .transform((v) => (v || "lax").toLowerCase())
    .pipe(z.enum(["lax", "strict", "none"])),
  // --- Web Push (staff app); empty = VAPID keys generated once & stored in the database ---
  VAPID_PUBLIC_KEY: str(""),
  VAPID_PRIVATE_KEY: str(""),
  VAPID_SUBJECT: str(""),
  HELPDESK_WHATSAPP: str(""),
  // --- Sign in with Google: OAuth client ID (Google Cloud Console > Credentials); empty = button hidden ---
  GOOGLE_CLIENT_ID: str(""),
  GOOGLE_CERTS_URL: str("https://www.googleapis.com/oauth2/v1/certs"),
  // --- face recognition (SFace cosine). Test data: same person 0.70–0.92, other people 0.33–0.41 ---
  MATCH_THRESHOLD: num(0.5),
  CONSISTENCY_THRESHOLD: num(0.45),
  MIN_DETECTION_SCORE: num(0.6),
  // face photo quality (every frame): min face width relative to photo width, face brightness 0–255,
  // sharpness (Laplacian variance; 0 = not checked, each attempt's value is logged in attempts.scores for tuning)
  MIN_FACE_WIDTH: num(0.15),
  MIN_FACE_BRIGHTNESS: num(40),
  MAX_FACE_BRIGHTNESS: num(235),
  MIN_FACE_SHARPNESS: num(0),
  SECOND_FACE_MAX_RATIO: num(0.8),
  TEMPLATE_UPDATE_MIN: num(0.65),
  TEMPLATE_UPDATE_WEIGHT: num(0.1),
  // --- head movement re-checked on the server (nose position between the eyes, 0.5 = straight) ---
  YAW_LEFT_MIN: num(0.58),
  YAW_RIGHT_MAX: num(0.42),
  YAW_CENTER_MIN: num(0.36),
  YAW_CENTER_MAX: num(0.64),
  SWAP_LEFT_RIGHT: bool(false),
});

function load() {
  const r = Env.safeParse(process.env);
  if (!r.success) {
    const lines = r.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid .env configuration:\n${lines}`);
  }
  const e = r.data;
  if (process.env.NODE_ENV === "production" && e.JWT_SECRET === "ganti-dengan-string-acak-panjang") {
    throw new Error("Invalid .env configuration:\n  JWT_SECRET: must be changed in production (use a long random string).");
  }
  return {
    ...e,
    MODELS_DIR: path.resolve(API_DIR, e.MODELS_DIR),
    STORAGE_DIR: path.resolve(API_DIR, e.STORAGE_DIR),
    API_DIR,
    DEBUG: process.env.NODE_ENV !== "production",
  };
}

export const settings = load();
export type Settings = typeof settings;
