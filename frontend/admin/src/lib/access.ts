import type { Role } from "./types";

/**
 * Web dashboard access matrix (mirrors backend rules: @Roles and unit scope in core/auth.ts).
 *
 * | Menu               | HR Admin                                    | Unit Head                            |
 * |--------------------|---------------------------------------------|--------------------------------------|
 * | Unit filter        | global (selectable)                         | — (locked to own unit, hidden)       |
 * | Dashboard          | read                                        | read (own unit)                      |
 * | Attendance         | read                                        | read (own unit)                      |
 * | Requests           | read (row → detail)                         | approve / reject (own unit)          |
 * | Staff              | add / edit / deactivate (all units)         | add / edit / deactivate (own unit)   |
 * | Schedule / Shift   | read                                        | edit (own unit)                      |
 * | Reports            | read + export                               | read + export (own unit)             |
 * | Documents          | full (company files, categories, staff files) | read (staff files: own unit)       |
 * | Manage Unit/Admin  | full                                        | —                                    |
 * | Settings           | Location, Shift hours, Patterns, Holidays, Rules, SMTP | Notifications             |
 */
export type MenuKey = "dashboard" | "absensi" | "pengajuan" | "karyawan" | "jadwal" | "laporan" | "dokumen" | "kelolaUnit" | "kelolaAdmin" | "pengaturan" | "profil";
export type SettingsSection = "lokasi" | "shift" | "pola" | "libur" | "bantuan" | "smtp" | "notif";

export interface Access {
  menus: ReadonlySet<MenuKey>;
  /** Sidebar unit filter (HR Admin). Unit Heads are always locked to their unit, no filter. */
  unitFilter: boolean;
  /** Manage admin accounts & units (HR Admin). */
  manage: boolean;
  /** Add/edit/deactivate staff: HR Admin in all units, Unit Head only in their unit. */
  manageStaff: boolean;
  /** Edit own unit's schedule (Unit Head; HR Admin can turn this off in Aturan persetujuan / approval rules). */
  editSchedule: boolean;
  /** Decide own unit's requests (Unit Head). Buttons still follow the server's can_review flag. */
  review: boolean;
  /** Upload, edit, delete documents and manage file categories (HR Admin). */
  manageFiles: boolean;
  /** View staff attendance & request history on the detail page. */
  monitor: boolean;
  settings: readonly SettingsSection[];
}

const ACCESS: Record<Exclude<Role, "staff">, Access> = {
  admin: {
    menus: new Set(["dashboard", "absensi", "pengajuan", "karyawan", "jadwal", "laporan", "dokumen", "kelolaUnit", "kelolaAdmin", "pengaturan", "profil"]),
    unitFilter: true,
    manage: true,
    manageStaff: true,
    editSchedule: false,
    review: false,
    manageFiles: true,
    monitor: true,
    settings: ["lokasi", "shift", "pola", "libur", "bantuan", "smtp"],
  },
  unit_head: {
    menus: new Set(["dashboard", "absensi", "pengajuan", "karyawan", "jadwal", "laporan", "dokumen", "pengaturan", "profil"]),
    unitFilter: false,
    manage: false,
    manageStaff: true,
    editSchedule: true,
    review: true,
    manageFiles: false,
    monitor: true,
    settings: ["pola", "notif"],
  },
};

const NONE: Access = { menus: new Set(), unitFilter: false, manage: false, manageStaff: false, editSchedule: false, review: false, manageFiles: false, monitor: false, settings: [] };

export function accessFor(role: Role): Access {
  return role === "staff" ? NONE : ACCESS[role];
}

/** The menu that owns a path (for route guards). */
export const ROUTES: [prefix: string, menu: MenuKey][] = [
  ["/attendance", "absensi"],
  ["/requests", "pengajuan"],
  ["/staff", "karyawan"],
  ["/schedule", "jadwal"],
  ["/reports", "laporan"],
  ["/documents", "dokumen"],
  ["/units", "kelolaUnit"],
  ["/admins", "kelolaAdmin"],
  ["/settings", "pengaturan"],
  ["/profile", "profil"],
];

export function menuOf(path: string): MenuKey {
  return ROUTES.find(([p]) => path === p || path.startsWith(p + "/"))?.[1] ?? "dashboard";
}
