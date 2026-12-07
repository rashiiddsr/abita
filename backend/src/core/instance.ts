/**
 * Picks the primary process per database. When the host runs more than one API process, scheduled jobs
 * (check-out reminders, email queue) run in only one process to prevent duplicate sends.
 * Uses MySQL GET_LOCK on a dedicated connection; the lock is released when the process stops and taken over by another.
 */
import mysql from "mysql2/promise";
import { log } from "../common/logger";
import { settings } from "./config";

const TICK_MS = 30_000; // also keeps the lock connection alive (prevents MySQL idle timeout)
let conn: mysql.Connection | null = null;
let primary = false;
let warned = false;

export const isPrimary = () => primary;

const url = () => process.env.DATABASE_URL || settings.DATABASE_URL;
const lockName = () => `abita:${new URL(url()).pathname.slice(1) || "abita"}:jobs`.slice(0, 64);

function drop() {
  primary = false;
  conn?.destroy();
  conn = null;
}

async function tick() {
  try {
    if (primary && conn) {
      await conn.query("SELECT 1");
      return;
    }
    if (!conn) {
      conn = await mysql.createConnection({ uri: url() });
      conn.on("error", drop); // connection lost: the lock is released and re-acquired on the next tick
    }
    const [rows] = (await conn.query("SELECT GET_LOCK(?, 0) AS ok", [lockName()])) as unknown as [{ ok: number | null }[]];
    primary = Number(rows[0]?.ok) === 1;
    if (primary) log("info", "app", "Scheduled jobs run in this process", { pid: process.pid });
    else if (!warned) {
      warned = true;
      log("warn", "app", "Another API process uses this database; scheduled jobs run there", { hint: "Expected briefly during a restart; if persistent, the host runs multiple API processes." });
    }
  } catch (e) {
    drop();
    log("warn", "app", `Job lock unavailable: ${(e as Error).message}`);
  }
}

/** Called once at server start; other processes try to take over every 30 seconds. */
export function startInstanceLock() {
  void tick();
  setInterval(() => void tick(), TICK_MS).unref();
}
