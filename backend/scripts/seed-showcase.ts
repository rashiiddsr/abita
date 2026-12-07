/**
 * Showcase data for screenshots, demos and the user manual: ~40 staff in 6 units, a month of attendance (on time,
 * late, absent), schedules, leave and shift-swap requests, notifications, holidays and company documents.
 *
 *   npm run db:seed:showcase      (empties the database, runs `seed.ts --reset --demo`, then adds the showcase data)
 *
 * Refuses to run unless the database name ends in _showcase or _demo, so real data is never mixed with sample data.
 * Every account created here uses the password "demo1234" (the demo accounts from seed.ts keep theirs).
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { hashPassword } from "../src/core/auth";
import { saveFile } from "../src/core/storage";
import { addDays, monthKey, nextMonth, today } from "../src/core/time";
import { db, pool, schema } from "../src/db";
import { syncUnitHead } from "../src/domain/services";

const { offices, units, users, shiftTypes, shiftAssignments, attendances, leaveRequests, swapRequests, notifications, holidays, schedulePeriods, fileFolders, files, appSettings } = schema;

const PASSWORD = "demo1234";
const NEW_UNITS = ["Rawat Inap Lt. 3", "Laboratorium", "Radiologi"];
const HEADS: [string, string, string, string][] = [
  ["KU-RI3", "Ns. Maria Simanjuntak, S.Kep", "kepala.ri3@example.com", "Rawat Inap Lt. 3"],
  ["KU-LAB", "dr. Hendra Wijaya, Sp.PK", "kepala.lab@example.com", "Laboratorium"],
  ["KU-RAD", "Yohana Purba, S.Tr.Rad", "kepala.rad@example.com", "Radiologi"],
];
// name, unit, employment type, institution / vendor
const STAFF: [string, string, string, string | null][] = [
  ["Ahmad Fauzi", "Farmasi Rawat Jalan", "tetap", null],
  ["Nur Aisyah", "Farmasi Rawat Jalan", "magang", "Universitas Batam (UNIBA)"],
  ["Rizky Pratama", "Farmasi Rawat Jalan", "outsourcing", "PT Mitra Layanan"],
  ["Putri Ayu Lestari", "Farmasi Rawat Jalan", "tetap", null],
  ["Fajar Nugroho", "Farmasi Rawat Jalan", "magang", "Poltekkes Tanjungpinang"],
  ["Dimas Saputra", "Rekam Medis", "tetap", null],
  ["Wulan Sari", "Rekam Medis", "outsourcing", "PT Mitra Layanan"],
  ["Yusuf Hidayat", "Rekam Medis", "magang", "Universitas Batam (UNIBA)"],
  ["Indah Permata", "Rekam Medis", "tetap", null],
  ["Ns. Agus Salim", "IGD", "tetap", null],
  ["Ns. Lia Amelia", "IGD", "tetap", null],
  ["Ns. Bayu Firmansyah", "IGD", "tetap", null],
  ["Sinta Maharani", "IGD", "magang", "Poltekkes Tanjungpinang"],
  ["Rudi Hartono", "IGD", "outsourcing", "PT Garda Medika"],
  ["Ns. Desi Natalia", "Rawat Inap Lt. 3", "tetap", null],
  ["Ns. Kevin Sitorus", "Rawat Inap Lt. 3", "tetap", null],
  ["Ns. Ratna Dewi", "Rawat Inap Lt. 3", "tetap", null],
  ["Ayu Wandira", "Rawat Inap Lt. 3", "magang", "STIKes Awal Bros Batam"],
  ["Hendri Gunawan", "Rawat Inap Lt. 3", "outsourcing", "PT Garda Medika"],
  ["Fitri Handayani", "Rawat Inap Lt. 3", "magang", "STIKes Awal Bros Batam"],
  ["Andre Kurniawan", "Laboratorium", "tetap", null],
  ["Mega Silvia", "Laboratorium", "tetap", null],
  ["Taufik Rahman", "Laboratorium", "magang", "Poltekkes Tanjungpinang"],
  ["Novi Anggraini", "Laboratorium", "outsourcing", "PT Mitra Layanan"],
  ["Samuel Tambunan", "Radiologi", "tetap", null],
  ["Citra Kirana", "Radiologi", "tetap", null],
  ["Irfan Maulana", "Radiologi", "magang", "Universitas Batam (UNIBA)"],
  ["Lusiana Hutapea", "Radiologi", "outsourcing", "PT Mitra Layanan"],
];
const PATTERNS: (string | null)[][] = [
  ["Pagi", "Pagi", "Siang", "Siang", "Malam", null, null],
  ["Siang", "Malam", null, "Pagi", "Pagi", "Siang", null],
  ["Pagi", "Siang", "Pagi", "Siang", "Pagi", null, null],
  ["Malam", null, null, "Pagi", "Pagi", "Siang", "Siang"],
];
const LEAVE_REASONS = [
  ["izin", "Mengurus administrasi kependudukan di kantor Disdukcapil."],
  ["izin", "Menghadiri wisuda adik di Tanjungpinang."],
  ["sakit", "Demam dan flu, sudah periksa ke dokter."],
  ["izin", "Acara pernikahan keluarga."],
  ["sakit", "Gangguan pencernaan, disarankan istirahat 2 hari."],
  ["izin", "Ujian akhir semester di kampus."],
  ["izin", "Mengantar orang tua kontrol ke rumah sakit."],
  ["sakit", "Sakit kepala berat (migrain)."],
] as const;

/** WIB wall-clock time on a date -> UTC Date (the database stores UTC). */
const wib = (day: string, hhmm: string, plusMin = 0) => {
  const [h, m] = hhmm.split(":").map(Number);
  const [y, mo, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h - 7, m + plusMin));
};
let seed = 20261207;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(ns|dr)\.\s*/, "")
    .replace(/,.*$/, "")
    .replace(/[^a-z ]/g, "")
    .trim()
    .replace(/\s+/g, ".");

/** Smallest valid one-page PDF with a title line (for the sample company documents). */
function tinyPdf(title: string): Buffer {
  const text = title.replace(/[()\\]/g, "");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${44 + text.length} >>\nstream\nBT /F1 18 Tf 72 760 Td (${text}) Tj ET\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function main() {
  const dbName = new URL(process.env.DATABASE_URL ?? "mysql://x/").pathname.slice(1);
  if (!/_(showcase|demo)$/.test(dbName)) throw new Error(`Refusing to seed showcase data into "${dbName}": use a database whose name ends in _showcase or _demo.`);
  // checked first: the base seed empties every table
  execSync("npx tsx scripts/seed.ts --reset --demo", { cwd: path.resolve(__dirname, ".."), stdio: "inherit", env: process.env });
  const t = today();
  const hash = await hashPassword(PASSWORD);
  const [office] = await db().select().from(offices).limit(1);
  if (!office) throw new Error("Run `seed.ts --demo` first.");
  await db().update(offices).set({ name: "RS Awal Bros Botania", address: "Jl. Raja Isa, Batam Kota, Kepulauan Riau", radiusM: 150 }).where(eq(offices.id, office.id));

  // units and their heads
  for (const name of NEW_UNITS) if (!(await db().select().from(units).where(eq(units.name, name))).length) await db().insert(units).values({ name });
  for (const [code, name, email, unit] of HEADS) {
    const [{ id }] = await db().insert(users).values({ employeeCode: code, name, email, passwordHash: hash, role: "unit_head", officeId: office.id, unit, employmentType: "tetap", isActive: true, phone: "0812" + String(Math.floor(rand() * 1e8)).padStart(8, "0") }).$returningId();
    const [u] = await db().select().from(users).where(eq(users.id, id));
    await syncUnitHead(u);
  }

  // staff
  let n = 4;
  for (const [name, unit, etype, inst] of STAFF) {
    const code = `2026${String(n++).padStart(4, "0")}`;
    const start = etype === "magang" ? addDays(t, -Math.floor(40 + rand() * 60)) : addDays(t, -Math.floor(200 + rand() * 900));
    await db()
      .insert(users)
      .values({
        employeeCode: code,
        name,
        email: `${slug(name)}@example.com`,
        phone: "0813" + String(Math.floor(rand() * 1e8)).padStart(8, "0"),
        passwordHash: hash,
        role: "staff",
        officeId: office.id,
        unit,
        employmentType: etype,
        institution: inst,
        periodStart: start,
        isActive: true,
        faceEnrolledAt: new Date(Date.parse(start + "T03:00:00Z")),
        faceEmbedding: Buffer.alloc(512, 1), // placeholder: the account counts as "face registered"
        lastSeenAt: wib(t, "07:05"),
      });
  }
  // one inactive account, to show the filter
  await db().update(users).set({ isActive: false }).where(eq(users.email, "lusiana.hutapea@example.com"));
  // the demo staff from seed.ts also count as face-registered
  await db().update(users).set({ faceEmbedding: Buffer.alloc(512, 1), faceEnrolledAt: wib(addDays(t, -60), "08:00") }).where(eq(users.role, "staff"));

  const staff = await db().select().from(users).where(and(eq(users.role, "staff"), eq(users.isActive, true)));
  const types = new Map((await db().select().from(shiftTypes)).map((s) => [s.name, s]));
  const start = `${monthKey(addDays(`${t.slice(0, 8)}01`, -1))}-01`; // first day of last month
  const end = addDays(`${nextMonth(t)}-01`, 27);

  // schedules: rotating patterns, last month to the end of next month
  await db().delete(shiftAssignments).where(inArray(shiftAssignments.userId, staff.map((s) => s.id)));
  const assigned = new Map<string, string>(); // `${userId}:${date}` -> shift name
  const rows: (typeof shiftAssignments.$inferInsert)[] = [];
  staff.forEach((u, i) => {
    const pattern = PATTERNS[i % PATTERNS.length];
    let k = i;
    for (let d = start; d <= end; d = addDays(d, 1), k++) {
      const name = pattern[k % pattern.length];
      if (!name) continue;
      assigned.set(`${u.id}:${d}`, name);
      rows.push({ userId: u.id, date: d, shiftTypeId: types.get(name)!.id });
    }
  });
  for (let i = 0; i < rows.length; i += 500) await db().insert(shiftAssignments).values(rows.slice(i, i + 500));
  const allUnits = (await db().select().from(units)).map((u) => u.name);
  for (const unit of allUnits) {
    await db().insert(schedulePeriods).values({ unit, month: monthKey(start), status: "published", publishedAt: wib(addDays(start, -6), "10:00") });
    await db().insert(schedulePeriods).values({ unit, month: monthKey(t), status: "published", publishedAt: wib(addDays(`${t.slice(0, 8)}01`, -6), "10:00") });
    // next month: most units published, two still drafting (shows the reminder)
    const draft = unit === "IGD" || unit === "Radiologi";
    await db().insert(schedulePeriods).values({ unit, month: nextMonth(t), status: draft ? "draft" : "published", publishedAt: draft ? null : wib(addDays(t, -2), "14:00") });
  }

  // leave requests (approved ones also explain absences)
  const heads = await db().select().from(users).where(eq(users.role, "unit_head"));
  const headOf = (unit: string | null) => heads.find((h) => h.unit === unit) ?? heads[0];
  const onLeave = new Set<string>();
  const leaves: (typeof leaveRequests.$inferInsert)[] = [];
  staff.slice(0, 16).forEach((u, i) => {
    const [kind, reason] = LEAVE_REASONS[i % LEAVE_REASONS.length];
    const offset = i < 5 ? 1 + i : -(3 + i * 2); // first five upcoming & pending, the rest past
    const s = addDays(t, offset);
    const e = addDays(s, kind === "sakit" ? 1 : 0);
    const status = i < 5 ? "pending" : i % 6 === 0 ? "rejected" : "approved";
    leaves.push({
      userId: u.id,
      kind,
      startDate: s,
      endDate: e,
      reason,
      status,
      reviewerId: status === "pending" ? null : headOf(u.unit).id,
      reviewNote: status === "rejected" ? "Jadwal unit sedang padat, mohon ajukan di tanggal lain." : null,
      createdAt: wib(addDays(s, -3), "09:12"),
      reviewedAt: status === "pending" ? null : wib(addDays(s, -2), "11:30"),
    });
    if (status === "approved") for (let d = s; d <= e; d = addDays(d, 1)) onLeave.add(`${u.id}:${d}`);
  });
  await db().insert(leaveRequests).values(leaves);

  // attendance: last month up to today
  const nowWib = new Date(Date.now() + 7 * 3600_000).toISOString().slice(11, 16);
  const atts: (typeof attendances.$inferInsert)[] = [];
  for (const u of staff) {
    for (let d = start; d <= t; d = addDays(d, 1)) {
      const name = assigned.get(`${u.id}:${d}`);
      if (!name || onLeave.has(`${u.id}:${d}`)) continue;
      const st = types.get(name)!;
      const s = st.startTime.slice(0, 5);
      const e = st.endTime.slice(0, 5);
      const r = rand();
      if (r < 0.04 && d !== t) continue; // absent
      if (d === t && s > nowWib) continue; // shift has not started yet
      const late = r > 0.86 ? Math.floor(4 + rand() * 25) : 0;
      const inAt = wib(d, s, late ? late : -Math.floor(3 + rand() * 20));
      const base = { userId: u.id, workDate: d, lat: office.lat + (rand() - 0.5) * 0.0008, lng: office.lng + (rand() - 0.5) * 0.0008, accuracy: 8 + rand() * 20, distanceM: 10 + rand() * 70, matchScore: 0.74 + rand() * 0.16, shiftTypeId: st.id, source: "face" };
      atts.push({ ...base, type: "in", checkedAt: inAt, lateMinutes: late || null });
      const overnight = e <= s;
      const outDay = overnight ? addDays(d, 1) : d;
      if (outDay < t || (outDay === t && e <= nowWib)) atts.push({ ...base, type: "out", checkedAt: wib(outDay, e, Math.floor(rand() * 25)), lateMinutes: null });
    }
  }
  for (let i = 0; i < atts.length; i += 500) await db().insert(attendances).values(atts.slice(i, i + 500));

  // shift swaps: two waiting for the Unit Head, two decided
  const swaps: (typeof swapRequests.$inferInsert)[] = [];
  for (const [i, status] of (["pending", "pending", "approved", "rejected"] as const).entries()) {
    const a = staff[20 + i];
    const b = staff.find((x) => x.unit === a.unit && x.id !== a.id)!;
    const d = addDays(t, i < 2 ? 3 + i : -5 - i);
    const from = assigned.get(`${a.id}:${d}`) ?? "Pagi";
    const to = from === "Pagi" ? "Siang" : "Pagi";
    swaps.push({
      userId: a.id,
      date: d,
      fromShiftTypeId: types.get(from)!.id,
      toShiftTypeId: types.get(to)!.id,
      targetUserId: b.id,
      peerStatus: "accepted",
      reason: pick(["Ada keperluan keluarga pagi hari.", "Jadwal kuliah bentrok.", "Kontrol ke dokter gigi."]),
      status,
      reviewerId: status === "pending" ? null : headOf(a.unit).id,
      createdAt: wib(addDays(d, -4), "13:40"),
      reviewedAt: status === "pending" ? null : wib(addDays(d, -3), "08:15"),
    });
  }
  await db().insert(swapRequests).values(swaps);

  // notifications for the dashboard accounts
  const admins = await db().select().from(users).where(inArray(users.role, ["admin", "unit_head"]));
  const notes: (typeof notifications.$inferInsert)[] = [];
  for (const a of admins) {
    notes.push(
      { userId: a.id, kind: "leave", title: "Pengajuan izin baru", body: `${staff[0].name} mengajukan izin untuk ${addDays(t, 1)}.`, link: "/requests", createdAt: wib(t, "08:12") },
      { userId: a.id, kind: "swap", title: "Permintaan tukar shift", body: `${staff[20].name} ingin menukar shift dengan rekan satu unit.`, link: "/requests", createdAt: wib(t, "07:40") },
      { userId: a.id, kind: "attendance", title: "3 karyawan terlambat hari ini", body: "Lihat rekap absensi untuk detailnya.", link: "/attendance", createdAt: wib(t, "07:31"), readAt: null },
      { userId: a.id, kind: "schedule", title: `Jadwal ${nextMonth(t)} belum diterbitkan (IGD, Radiologi)`, body: "Batas terbit tanggal 25.", link: "/schedule", createdAt: wib(addDays(t, -1), "09:00"), readAt: wib(addDays(t, -1), "09:30") },
    );
  }
  await db().insert(notifications).values(notes);

  // holidays around this period
  const year = Number(t.slice(0, 4));
  const hol: [string, string, string][] = [
    [`${year}-12-24`, "Cuti Bersama Natal", "cuti_bersama"],
    [`${year}-12-25`, "Hari Raya Natal", "nasional"],
    [`${year + 1}-01-01`, "Tahun Baru Masehi", "nasional"],
    [`${year}-08-17`, "Hari Kemerdekaan RI", "nasional"],
    [`${year}-10-01`, "Hari Kesaktian Pancasila", "khusus"],
  ];
  for (const [date, name, kind] of hol) if (!(await db().select().from(holidays).where(eq(holidays.date, date))).length) await db().insert(holidays).values({ date, name, kind });

  // company documents
  const admin = admins.find((a) => a.role === "admin")!;
  const folders: [string, string, string[], [string, string][]][] = [
    ["SOP & Kebijakan", "Standar prosedur operasional dan kebijakan rumah sakit.", [], [["SOP Presensi Karyawan", "sop-presensi"], ["Kebijakan Cuti dan Izin", "kebijakan-cuti"], ["Kode Etik Karyawan", "kode-etik"]]],
    ["Formulir", "Formulir yang sering dipakai.", [], [["Formulir Tukar Shift Manual", "form-tukar-shift"], ["Formulir Lembur", "form-lembur"]]],
    ["Materi Orientasi Magang", "Materi wajib dibaca peserta magang minggu pertama.", [], [["Panduan Orientasi Magang", "orientasi-magang"], ["Denah Rumah Sakit", "denah-rs"]]],
    ["Protokol IGD", "Khusus unit IGD.", ["IGD"], [["Alur Triase IGD", "triase-igd"]]],
  ];
  for (const [name, description, unitList, docs] of folders) {
    const [{ id }] = await db()
      .insert(fileFolders)
      .values({ name, description, units: unitList, employmentTypes: name.includes("Magang") ? ["magang"] : [], createdBy: admin.id })
      .$returningId();
    for (const [title, file] of docs) {
      const data = tinyPdf(title);
      const path = await saveFile(`files/company/${id}/${file}.pdf`, data);
      await db().insert(files).values({ folderId: id, name: title, ext: ".pdf", mime: "application/pdf", size: data.length, path, uploadedBy: admin.id });
    }
  }

  await db()
    .insert(appSettings)
    .values({ key: "helpdesk_whatsapp", value: { v: "6281234567890" } })
    .onDuplicateKeyUpdate({ set: { value: { v: "6281234567890" } } });
  console.log(`Showcase data: ${STAFF.length + HEADS.length} accounts (password "${PASSWORD}"), ${rows.length} shifts, ${atts.length} attendance records, ${leaves.length} leave and ${swaps.length} swap requests.`);
}

main()
  .then(() => pool().end())
  .catch(async (e) => {
    console.error("Showcase seed failed:", e.message);
    await pool().end();
    process.exit(1);
  });
