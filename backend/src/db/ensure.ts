/**
 * Small, idempotent schema changes, run at API start (and by the seed) so older databases
 * (e.g. on hosting) don't need a manual `npm run db:push`.
 */
import type mysql from "mysql2/promise";

/** All the schema changes below, in order. */
export async function ensureSchema(pool: mysql.Pool) {
  await ensureUnitHeads(pool);
  await ensurePushSubscriptions(pool);
  await ensureSessionVersion(pool);
  await ensureFiles(pool);
}

/** unit_heads table (many Unit Heads per unit); the old units.head_user_id column is moved there, then dropped. */
export async function ensureUnitHeads(pool: mysql.Pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS unit_heads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unit_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME(3) NOT NULL,
    UNIQUE KEY uq_unit_head (unit_id, user_id),
    KEY ix_unit_head_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  // old units.head_user_id column (one head per unit): move its data, then drop the column
  const [cols] = (await pool.query("SELECT COUNT(*) n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'units' AND COLUMN_NAME = 'head_user_id'")) as unknown as [{ n: number }[]];
  if (Number(cols[0].n)) {
    await pool.query("INSERT IGNORE INTO unit_heads (unit_id, user_id, created_at) SELECT id, head_user_id, UTC_TIMESTAMP(3) FROM units WHERE head_user_id IS NOT NULL");
    await pool.query("ALTER TABLE units DROP COLUMN head_user_id");
  }
}

/** push_subscriptions table (staff app Web Push). */
export async function ensurePushSubscriptions(pool: mysql.Pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS push_subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    endpoint VARCHAR(500) NOT NULL,
    p256dh VARCHAR(200) NOT NULL,
    auth VARCHAR(100) NOT NULL,
    user_agent VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL,
    last_used_at DATETIME(3) NULL,
    UNIQUE KEY uq_push_endpoint (endpoint),
    KEY ix_push_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
}

/** users.session_version column (old sessions become invalid after a password change / reset). */
export async function ensureSessionVersion(pool: mysql.Pool) {
  const [cols] = (await pool.query("SELECT COUNT(*) n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'session_version'")) as unknown as [{ n: number }[]];
  if (!Number(cols[0].n)) await pool.query("ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 0");
}

/** Initial staff file categories (only while the table is empty). */
export const DEFAULT_FILE_CATEGORIES = ["Identitas", "Kontrak kerja", "STR / SIP", "Sertifikat", "Lainnya"];

/** Document tables: file_categories, file_folders (company files), files. */
export async function ensureFiles(pool: mysql.Pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS file_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    UNIQUE KEY uq_file_category_name (name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await pool.query(`CREATE TABLE IF NOT EXISTS file_folders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500) NULL,
    available_from DATE NULL,
    units JSON NOT NULL,
    employment_types JSON NOT NULL,
    notify_pending TINYINT(1) NOT NULL DEFAULT 0,
    reminder_date DATE NULL,
    reminder_message VARCHAR(255) NULL,
    reminder_sent_at DATETIME(3) NULL,
    created_by INT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await pool.query(`CREATE TABLE IF NOT EXISTS files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    folder_id INT NULL,
    owner_id INT NULL,
    category_id INT NULL,
    name VARCHAR(160) NOT NULL,
    ext VARCHAR(10) NOT NULL,
    mime VARCHAR(120) NOT NULL,
    size INT NOT NULL,
    path VARCHAR(255) NOT NULL,
    uploaded_by INT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY ix_files_folder (folder_id),
    KEY ix_files_owner (owner_id, category_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  // reminder columns (added after the table was first created)
  const cols: [string, string][] = [
    ["notify_pending", "TINYINT(1) NOT NULL DEFAULT 0"],
    ["reminder_date", "DATE NULL"],
    ["reminder_message", "VARCHAR(255) NULL"],
    ["reminder_sent_at", "DATETIME(3) NULL"],
  ];
  const [have] = (await pool.query("SELECT COLUMN_NAME c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'file_folders'")) as unknown as [{ c: string }[]];
  const existing = new Set(have.map((r) => r.c));
  for (const [name, type] of cols) if (!existing.has(name)) await pool.query(`ALTER TABLE file_folders ADD COLUMN ${name} ${type}`);
  const [rows] = (await pool.query("SELECT COUNT(*) n FROM file_categories")) as unknown as [{ n: number }[]];
  if (!Number(rows[0].n)) await pool.query("INSERT IGNORE INTO file_categories (name, created_at) VALUES ?", [DEFAULT_FILE_CATEGORIES.map((n) => [n, new Date()])]);
}
