/**
 * Takes the screenshots used in the user manual (docs/manual/shots/*.jpg).
 *
 * Prerequisites: API + frontend running on the showcase database (see docs/manual/README.md):
 *   backend:  DATABASE_URL=mysql://root:@127.0.0.1:3306/abita_showcase npm run db:seed:showcase, then start the API
 *   frontend: node server.mjs
 * Usage: node docs/manual/capture.mjs [only-this-shot-name ...]
 * Env: WEB_URL (default http://localhost:3000), API_URL (default http://localhost:3001), BROWSER (Chromium path).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "./cdp.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, "shots");
const WEB = process.env.WEB_URL ?? "http://localhost:3000";
const API = process.env.API_URL ?? "http://localhost:3001";
const only = new Set(process.argv.slice(2));
const want = (name) => !only.size || only.has(name);
const wantAny = (prefix) =>
  !only.size || [...only].some((n) => n.startsWith(prefix));
const DETAIL_OF = {
  "admin-staff": "admin-staff-detail",
  "admin-requests": "admin-request-detail",
  "admin-units": "admin-unit-detail",
  "admin-documents": "admin-document-folder",
};
const DASH_EXTRAS = [
  "admin-help-menu",
  "admin-notifications",
  "admin-account-menu",
  "admin-footer",
];
const OFFICE = { latitude: 1.1301, longitude: 104.0529, accuracy: 12 };

const ACCOUNTS = {
  hr: ["sdm@example.com", "admin123", "web-login"],
  head: ["kepala.igd@example.com", "kepala123", "web-login"],
  staff: ["20260001", "budi123", "app-login"],
};

async function login(page, who, app) {
  const [id, pw, endpoint] = ACCOUNTS[who];
  await page.goto(`${WEB}/${app}/login`);
  const status = await page.eval(
    `fetch(${JSON.stringify(`${API}/api/v1/auth/${endpoint}`)}, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ employee_code: ${JSON.stringify(id)}, password: ${JSON.stringify(pw)}, remember: true }) }).then((r) => r.status)`,
  );
  if (status !== 200) throw new Error(`Login ${who} failed (${status})`);
}

/** Id of the first item an API list returns (dashboard rows navigate on click, not through links). */
const firstId = (page, apiPath) =>
  page.eval(
    `fetch(${JSON.stringify(`${API}/api/v1/`)} + ${JSON.stringify(apiPath)}, { credentials: "include" }).then((r) => r.json()).then((b) => { const list = Array.isArray(b) ? b : (b.items ?? b.rows ?? b.users ?? b.data ?? []); return list[0]?.id ?? list[0]?.user?.id ?? null; })`,
  );

const browser = await launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--lang=id-ID",
  ],
});
const shot = async (page, name, opts) => {
  if (!want(name)) return;
  await page.shot(path.join(OUT, `${name}.jpg`), opts);
  console.log(`  ✓ ${name}`);
};

try {
  // ---------------------------------------------------------------- dashboard, HR Admin (desktop)
  const d =
    wantAny("admin-") &&
    !["admin-mobile", "admin-mobile-menu"].includes([...only][0] ?? "")
      ? await browser.newPage({ width: 1440, height: 900, scale: 1.5 })
      : null;
  if (d) {
    await d.goto(`${WEB}/admin/login`, 1200);
    await shot(d, "admin-login");
    await d.goto(`${WEB}/admin/forgot-password`);
    await shot(d, "admin-forgot");
    await login(d, "hr", "admin");
    const pages = [
      ["admin-dashboard", "/admin/dashboard"],
      ["admin-attendance", "/admin/attendance"],
      ["admin-requests", "/admin/requests"],
      ["admin-staff", "/admin/staff"],
      ["admin-schedule", "/admin/schedule"],
      ["admin-reports", "/admin/reports"],
      ["admin-documents", "/admin/documents"],
      ["admin-units", "/admin/units"],
      ["admin-admins", "/admin/admins"],
      ["admin-profile", "/admin/profile"],
      ["admin-settings-location", "/admin/settings?sec=lokasi"],
      ["admin-settings-shift", "/admin/settings?sec=shift"],
      ["admin-settings-pattern", "/admin/settings?sec=pola"],
      ["admin-settings-holiday", "/admin/settings?sec=libur"],
      ["admin-settings-help", "/admin/settings?sec=bantuan"],
      ["admin-settings-smtp", "/admin/settings?sec=smtp"],
    ];
    for (const [name, url] of pages) {
      const extras =
        name === "admin-dashboard"
          ? DASH_EXTRAS
          : DETAIL_OF[name]
            ? [DETAIL_OF[name]]
            : [];
      if (!want(name) && !extras.some(want)) continue;
      await d.goto(WEB + url, 900);
      await shot(d, name);
      if (name === "admin-dashboard" && DASH_EXTRAS.some(want)) {
        await d.click('[aria-label="Petunjuk penggunaan"]');
        await shot(d, "admin-help-menu");
        await d.click('[aria-label="Petunjuk penggunaan"]', 200);
        await d.click('[aria-label^="Notifikasi"]');
        await shot(d, "admin-notifications");
        await d.click('[aria-label^="Notifikasi"]', 200);
        await d.click('[aria-label="Menu akun"]');
        await shot(d, "admin-account-menu");
        await d.click('[aria-label="Menu akun"]', 200);
        await d.eval("window.scrollTo(0, document.body.scrollHeight)");
        await shot(d, "admin-footer");
      }
      const detail = {
        "admin-staff": ["admin/staff", "/admin/staff/", "admin-staff-detail"],
        "admin-requests": [
          "admin/leaves?status=pending",
          "/admin/requests/",
          "admin-request-detail",
        ],
        "admin-units": ["admin/units", "/admin/units/", "admin-unit-detail"],
        "admin-documents": [
          "admin/folders",
          "/admin/documents/",
          "admin-document-folder",
        ],
      }[name];
      if (detail && want(detail[2])) {
        const id = await firstId(d, detail[0]);
        if (id) {
          await d.goto(`${WEB}${detail[1]}${id}`, 900);
          await shot(d, detail[2]);
        } else console.log(`  - ${detail[2]}: no item found`);
      }
    }
  }

  // ---------------------------------------------------------------- dashboard, Unit Head
  const h = wantAny("head-")
    ? await browser.newPage({ width: 1440, height: 900, scale: 1.5 })
    : null;
  if (h) await login(h, "head", "admin");
  for (const [name, url] of [
    ["head-dashboard", "/admin/dashboard"],
    ["head-schedule", "/admin/schedule"],
    ["head-requests", "/admin/requests"],
    ["head-settings-notif", "/admin/settings?sec=notif"],
  ]) {
    if (!h || !want(name)) continue;
    await h.goto(WEB + url, 900);
    await shot(h, name);
  }

  // ---------------------------------------------------------------- dashboard on a phone
  const dm = wantAny("admin-mobile")
    ? await browser.newPage({ width: 390, height: 844, scale: 2, mobile: true })
    : null;
  if (dm) await login(dm, "hr", "admin");
  if (dm && want("admin-mobile")) {
    await dm.goto(`${WEB}/admin/dashboard`, 900);
    await shot(dm, "admin-mobile");
  }
  if (dm && want("admin-mobile-menu")) {
    await dm.click('[aria-label="Buka/tutup menu"]');
    await shot(dm, "admin-mobile-menu");
  }

  // ---------------------------------------------------------------- staff app (phone)
  if (!wantAny("staff-")) throw "done";
  const st = await browser.newPage({
    width: 390,
    height: 844,
    scale: 2,
    mobile: true,
  });
  await st
    .send("Browser.grantPermissions", {
      origin: WEB,
      permissions: ["geolocation", "videoCapture"],
      browserContextId: st.browserContextId,
    })
    .catch(() => undefined);
  await st.send("Emulation.setGeolocationOverride", OFFICE);
  if (want("staff-login")) {
    await st.goto(`${WEB}/staff/login`, 1200);
    await shot(st, "staff-login");
  }
  await login(st, "staff", "staff");
  for (const [name, url, pos] of [
    ["staff-home", "/staff/dashboard"],
    ["staff-shift", "/staff/shift"],
    ["staff-requests", "/staff/requests"],
    ["staff-profile", "/staff/profile", "bottom"],
    ["staff-notifications", "/staff/notifications"],
    ["staff-documents", "/staff/documents"],
    ["staff-account", "/staff/account"],
    ["staff-apps", "/staff/apps"],
    ["staff-attendance", "/staff/attendance"],
  ]) {
    if (!want(name) && !(name === "staff-attendance" && want("staff-face"))) continue;
    await st.goto(WEB + url, name === "staff-attendance" ? 3500 : 900);
    if (pos === "bottom")
      await st
        .eval("window.scrollTo(0, document.documentElement.scrollHeight)")
        .then(() => new Promise((r) => setTimeout(r, 400)));
    await shot(st, name);
    if (name === "staff-attendance" && want("staff-face")) {
      await st.eval(`[...document.querySelectorAll("button")].find((b) => /verifikasi wajah/i.test(b.textContent))?.click()`);
      await new Promise((r) => setTimeout(r, 5000));
      // the headless browser's fake camera shows a test pattern: blur it so only the on-screen guidance is visible
      await st.eval(`document.head.insertAdjacentHTML("beforeend", "<style>video, canvas { filter: blur(24px) grayscale(1) brightness(.38) !important; }</style>")`);
      await new Promise((r) => setTimeout(r, 300));
      await shot(st, "staff-face");
    }
  }
} catch (e) {
  if (e !== "done") throw e;
} finally {
  await browser.close();
}
console.log(`Screenshots in ${OUT}`);
