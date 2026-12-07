/**
 * Prepares the test database (abita_test), fills it with seed data, builds & starts the API on port 3099.
 * The main database (abita) is never touched.
 */
import { execSync, spawn, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import mysql from "mysql2/promise";

const API_DIR = path.resolve(__dirname, "..");
export const TEST_DB = process.env.TEST_DATABASE_URL ?? "mysql://root:@127.0.0.1:3306/abita_test";
const PORT = 3099;
let server: ChildProcess | null = null;
let googleCerts: http.Server | null = null;

/** Sign in with Google in tests: the API trusts a local certificate server; tests sign ID tokens with this key. */
export const GOOGLE_TEST = { clientId: "abita-test.apps.googleusercontent.com", kid: "abita-test-key", keyFile: path.join(os.tmpdir(), "abita-test-google-key.pem") };

async function startGoogleCerts(): Promise<string> {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  fs.writeFileSync(GOOGLE_TEST.keyFile, privateKey.export({ type: "pkcs8", format: "pem" }));
  const body = JSON.stringify({ [GOOGLE_TEST.kid]: publicKey.export({ type: "spki", format: "pem" }) });
  googleCerts = http.createServer((_req, res) => res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" }).end(body));
  await new Promise<void>((resolve) => googleCerts!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(googleCerts.address() as { port: number }).port}/certs`;
}

export async function setup() {
  if (!/abita_test|_test\b/.test(TEST_DB)) throw new Error("TEST_DATABASE_URL must be a test database (containing _test).");
  // test files (attendance photos, documents, attachments) are written to a temp folder, not mixed with backend/storage
  const STORAGE_DIR = path.join(os.tmpdir(), "abita-test-storage");
  const certsUrl = await startGoogleCerts();
  const env = { ...process.env, DATABASE_URL: TEST_DB, API_PORT: String(PORT), NODE_ENV: "test", API_RATE_PER_MIN: "100000", STORAGE_DIR, GOOGLE_CLIENT_ID: GOOGLE_TEST.clientId, GOOGLE_CERTS_URL: certsUrl };
  const run = (cmd: string, tty = false) => execSync(cmd, { cwd: API_DIR, env, stdio: tty ? "inherit" : "pipe" });
  // table structure: drizzle-kit needs a terminal, so it only runs when the test database is still empty
  const conn = await mysql.createConnection({ uri: TEST_DB });
  const [rows] = (await conn.query("SELECT COUNT(*) n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()")) as unknown as [{ n: number }[]];
  await conn.end();
  if (!rows[0].n) run("npx drizzle-kit push --config drizzle.config.ts --force", true);
  run("npx tsx scripts/seed.ts --reset --demo");
  run("npx nest build");
  server = spawn(process.execPath, ["dist/main.js"], { cwd: API_DIR, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  server.stdout?.on("data", (d) => (log += d));
  server.stderr?.on("data", (d) => (log += d));
  for (let i = 0; i < 120; i++) { // max. 60 s (the first start loads the face models)
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/api/v1/config`);
      if (r.ok) return;
    } catch {
      /* not ready yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Test API did not start:\n" + log.slice(-2000));
}

export async function teardown() {
  server?.kill();
  googleCerts?.close();
}
