/** Inline SVG diagrams for the manual, labelled per language. Brand colours: teal #007A87, dark #004650, red #E5484D. */

const box = (x, y, w, hh, title, sub, fill = "#ffffff", stroke = "#9fcdd2", tc = "#0d1726") =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
  <text x="${x + w / 2}" y="${y + (sub ? hh / 2 - 4 : hh / 2 + 5)}" text-anchor="middle" font-size="14" font-weight="600" fill="${tc}">${title}</text>
  ${sub ? sub.split("\n").map((l, i) => `<text x="${x + w / 2}" y="${y + hh / 2 + 14 + i * 14}" text-anchor="middle" font-size="11" fill="${tc === "#0d1726" ? "#5b6678" : tc}" opacity=".9">${l}</text>`).join("") : ""}</g>`;
const arrow = (x1, y1, x2, y2, label = "", dashed = false) =>
  `<g><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#007a87" stroke-width="2" ${dashed ? 'stroke-dasharray="6 5"' : ""} marker-end="url(#ah)"/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 7}" text-anchor="middle" font-size="11" fill="#00616b">${label}</text>` : ""}</g>`;
const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#007a87"/></marker></defs>`;
const svg = (w, hh, body) => `<svg viewBox="0 0 ${w} ${hh}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, sans-serif">${defs}${body}</svg>`;

const T = {
  id: {
    staff: ["Aplikasi Karyawan", "/staff · PWA di ponsel\nkamera & lokasi"],
    dash: ["Dasbor", "/admin · peramban\nAdmin SDM & Kepala Unit"],
    api: "API ABiTA · NestJS · /api/v1",
    auth: ["Autentikasi & peran", "cookie httpOnly"],
    face: ["Verifikasi wajah", "YuNet + SFace (ONNX)"],
    rules: ["Aturan bisnis", "jendela · geofence · jadwal"],
    jobs: ["Tugas terjadwal", "pengingat · email"],
    rt: ["Realtime", "SSE · Web Push"],
    db: ["MySQL / MariaDB", "data & audit"],
    fs: ["Penyimpanan file", "foto · SKD · dokumen"],
    mail: ["SMTP", "email"],
    google: ["Google", "Masuk dengan Google"],
    https: "HTTPS · JSON",
    flow: ["Buka sesi", "Kamera memandu", "3 foto dikirim", "Cek kualitas & gerak", "Cocokkan wajah", "Cek jendela & lokasi", "Tersimpan"],
    flowSub: ["tantangan acak", "jarak · cahaya · gerak", "ke server", "ketajaman · 1 wajah", "≥ 0,50 template", "jam shift · radius", "notifikasi dasbor"],
    ap: ["Karyawan mengajukan", "Kepala Unit memutuskan", "Disetujui", "Ditolak (alasan wajib)", "Eskalasi ke Admin SDM", "lewat 48 jam", "Jadwal / rekap diperbarui", "Karyawan diberi notifikasi"],
  },
  en: {
    staff: ["Staff app", "/staff · PWA on a phone\ncamera & location"],
    dash: ["Dashboard", "/admin · browser\nHR Admin & Unit Heads"],
    api: "ABiTA API · NestJS · /api/v1",
    auth: ["Auth & roles", "httpOnly cookie"],
    face: ["Face verification", "YuNet + SFace (ONNX)"],
    rules: ["Business rules", "windows · geofence · schedules"],
    jobs: ["Scheduled jobs", "reminders · email"],
    rt: ["Real time", "SSE · Web Push"],
    db: ["MySQL / MariaDB", "data & audit"],
    fs: ["File storage", "photos · sick notes · documents"],
    mail: ["SMTP", "email"],
    google: ["Google", "Sign in with Google"],
    https: "HTTPS · JSON",
    flow: ["Open session", "Camera guides", "3 frames sent", "Quality & motion", "Face match", "Window & location", "Saved"],
    flowSub: ["random challenge", "distance · light · turn", "to the server", "sharpness · 1 face", "≥ 0.50 template", "shift hours · radius", "dashboard notified"],
    ap: ["Staff submits", "Unit Head decides", "Approved", "Rejected (reason required)", "Escalated to HR Admin", "after 48 hours", "Schedule / records updated", "Staff notified"],
  },
};

export function architecture(lang) {
  const t = T[lang];
  return svg(
    900,
    430,
    `${box(20, 40, 200, 74, ...t.staff, "#e5f3f4", "#007a87")}
    ${box(20, 160, 200, 74, ...t.dash, "#e5f3f4", "#007a87")}
    ${box(20, 300, 200, 64, ...t.google, "#fff", "#c9d3dc")}
    <rect x="290" y="20" width="350" height="370" rx="14" fill="#004650"/>
    <text x="465" y="48" text-anchor="middle" font-size="14" font-weight="600" fill="#fff">${t.api}</text>
    ${box(310, 66, 310, 52, ...t.auth, "#0b5d66", "#2c8b95", "#fff")}
    ${box(310, 128, 310, 52, ...t.face, "#0b5d66", "#2c8b95", "#fff")}
    ${box(310, 190, 310, 52, ...t.rules, "#0b5d66", "#2c8b95", "#fff")}
    ${box(310, 252, 150, 52, ...t.jobs, "#0b5d66", "#2c8b95", "#fff")}
    ${box(470, 252, 150, 52, ...t.rt, "#0b5d66", "#2c8b95", "#fff")}
    <text x="465" y="335" text-anchor="middle" font-size="11" fill="#9fd4d9">Zod · Drizzle ORM · rate limit · audit log</text>
    <text x="465" y="352" text-anchor="middle" font-size="11" fill="#9fd4d9">ExcelJS · PDFKit · Nodemailer · web-push</text>
    ${box(700, 60, 180, 70, ...t.db, "#fff", "#c9d3dc")}
    ${box(700, 170, 180, 70, ...t.fs, "#fff", "#c9d3dc")}
    ${box(700, 280, 180, 70, ...t.mail, "#fff", "#c9d3dc")}
    ${arrow(220, 77, 288, 90, t.https)}
    ${arrow(220, 197, 288, 160)}
    ${arrow(220, 332, 288, 300, "ID token", true)}
    ${arrow(640, 120, 698, 100)}
    ${arrow(640, 210, 698, 205)}
    ${arrow(640, 280, 698, 312)}
    <circle cx="465" cy="404" r="4" fill="#e5484d"/>`,
  );
}

export function checkinFlow(lang) {
  const t = T[lang];
  const w = 118;
  let out = "";
  t.flow.forEach((title, i) => {
    const x = 10 + i * (w + 9);
    const last = i === t.flow.length - 1;
    out += `<rect x="${x}" y="30" width="${w}" height="86" rx="10" fill="${last ? "#007a87" : "#e5f3f4"}" stroke="${last ? "#007a87" : "#9fcdd2"}"/>
    <circle cx="${x + 18}" cy="50" r="11" fill="${last ? "#fff" : "#007a87"}"/><text x="${x + 18}" y="54" text-anchor="middle" font-size="11" font-weight="700" fill="${last ? "#007a87" : "#fff"}">${i + 1}</text>
    <text x="${x + w / 2}" y="84" text-anchor="middle" font-size="12" font-weight="600" fill="${last ? "#fff" : "#0d1726"}">${title}</text>
    <text x="${x + w / 2}" y="102" text-anchor="middle" font-size="10" fill="${last ? "#e5f3f4" : "#5b6678"}">${t.flowSub[i]}</text>`;
    if (!last) out += `<path d="M${x + w + 1} 73 l6 0" stroke="#007a87" stroke-width="2" marker-end="url(#ah)"/>`;
  });
  return svg(900, 140, out);
}

export function approvalFlow(lang) {
  const a = T[lang].ap;
  return svg(
    900,
    250,
    `${box(10, 90, 170, 60, a[0], "", "#e5f3f4", "#007a87")}
    ${box(240, 90, 190, 60, a[1], "", "#004650", "#004650", "#fff")}
    ${box(500, 20, 170, 54, a[2], "", "#eef8f1", "#7fc79a")}
    ${box(500, 98, 170, 54, a[3], "", "#fdf0f0", "#e3a0a3")}
    ${box(500, 176, 170, 60, a[4], a[5], "#fff6ea", "#e6b877")}
    ${box(730, 20, 160, 54, a[6], "", "#fff", "#c9d3dc")}
    ${box(730, 98, 160, 54, a[7], "", "#fff", "#c9d3dc")}
    ${arrow(180, 120, 238, 120)}
    ${arrow(430, 108, 498, 50)}
    ${arrow(430, 120, 498, 124)}
    ${arrow(430, 135, 498, 200, "", true)}
    ${arrow(670, 47, 728, 47)}
    ${arrow(670, 125, 728, 125)}
    ${arrow(670, 60, 728, 112, "", true)}`,
  );
}
