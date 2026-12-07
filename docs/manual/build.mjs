/**
 * Builds the ABiTA user manual PDFs (Indonesian and English) from content.mjs (one bilingual source) and the
 * screenshots in shots/. Output: frontend/admin/public/docs/ABiTA-Panduan-Pengguna.pdf and ABiTA-User-Manual.pdf
 * (served by the dashboard's help button). Rendering uses a local Chromium browser through cdp.mjs.
 *
 * Usage: node docs/manual/build.mjs [id|en]
 * The table of contents gets real page numbers: the PDF is rendered once, the page of every heading is read from
 * the PDF's link annotations, then the document is rendered again with those numbers filled in.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "../..");
const OUT_DIR = path.join(ROOT, "frontend/admin/public/docs");
const FILES = { id: "ABiTA-Panduan-Pengguna.pdf", en: "ABiTA-User-Manual.pdf" };
const svg = (f) => fs.readFileSync(path.join(ROOT, "brand", f), "utf8");
const LOGO = svg("abita-mark.svg");
const LOGO_WHITE = svg("abita-mark-white.svg");
const shotUrl = (name) => {
  const f = path.join(DIR, "shots", `${name}.jpg`);
  if (!fs.existsSync(f)) throw new Error(`Missing screenshot: shots/${name}.jpg (run capture.mjs)`);
  return pathToFileURL(f).href;
};

// ------------------------------------------------------------------ content helpers (used by content.*.mjs)

let figNo = 0;
export const h = {
  /** Desktop screenshot across the text width. */
  fig: (name, caption) => `<figure class="fig"><img src="${shotUrl(name)}" alt=""/><figcaption><b>{{FIG}} ${++figNo}.</b> ${caption}</figcaption></figure>`,
  /** One to three phone screenshots side by side. */
  phones: (items) =>
    `<div class="phones n${items.length}">${items.map(([name, caption]) => `<figure class="phone"><div class="frame"><img src="${shotUrl(name)}" alt=""/></div><figcaption><b>{{FIG}} ${++figNo}.</b> ${caption}</figcaption></figure>`).join("")}</div>`,
  steps: (items) => `<ol class="steps">${items.map((s) => `<li><span>${s}</span></li>`).join("")}</ol>`,
  list: (items) => `<ul class="list">${items.map((s) => `<li>${s}</li>`).join("")}</ul>`,
  note: (kind, title, body) => `<div class="note ${kind}"><div class="note-t">${title}</div><div>${body}</div></div>`,
  table: (head, rows, cls = "") => `<table class="tbl ${cls}"><thead><tr>${head.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
  code: (s) => `<pre class="code">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`,
  ui: (s) => `<span class="ui">${s}</span>`,
  kbd: (s) => `<kbd>${s}</kbd>`,
  cards: (items) => `<div class="cards">${items.map(([t, b]) => `<div class="card"><div class="card-t">${t}</div><div>${b}</div></div>`).join("")}</div>`,
  /** Raw diagram (inline SVG) with caption. */
  diagram: (svgMarkup, caption) => `<figure class="fig diagram">${svgMarkup}<figcaption><b>{{FIG}} ${++figNo}.</b> ${caption}</figcaption></figure>`,
};

// ------------------------------------------------------------------ document

const CSS = `
@page { size: A4; margin: 24mm 18mm 22mm 18mm; }
@page cover { margin: 0; }
@page back { margin: 0; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "Segoe UI", "Inter", system-ui, sans-serif; font-size: 10.2pt; line-height: 1.58; color: #1f2a37; }
h1, h2, h3, h4 { font-family: "Segoe UI Semibold", "Segoe UI", system-ui, sans-serif; color: #0d1726; line-height: 1.25; }
a { color: #007a87; text-decoration: none; }
b, strong { font-weight: 600; color: #0d1726; }
p { margin: 0 0 7pt; text-align: justify; hyphens: auto; }
.watermark { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; z-index: 0; pointer-events: none; }
.watermark div { transform: rotate(-35deg); font-size: 62pt; font-weight: 700; letter-spacing: .06em; color: rgba(0,122,135,.045); white-space: nowrap; text-align: center; line-height: 1.1; }
.watermark small { display: block; font-size: 15pt; letter-spacing: .3em; }
main, .page { position: relative; z-index: 1; }

/* cover */
.cover { page: cover; height: 297mm; width: 210mm; position: relative; overflow: hidden; color: #fff; background: linear-gradient(150deg, #0b95a2 0%, #007a87 38%, #004650 100%); break-after: page; }
.cover .rings { position: absolute; right: -170mm; top: -120mm; width: 430mm; height: 430mm; opacity: .16; }
.cover .top { position: absolute; left: 20mm; top: 20mm; right: 20mm; display: flex; align-items: center; gap: 4mm; }
.cover .top svg { width: 15mm; height: 15mm; }
.cover .brand { font-size: 17pt; font-weight: 700; letter-spacing: -.01em; }
.cover .brand i { font-style: normal; color: #ff8a8e; }
.cover .org { font-size: 8.5pt; letter-spacing: .16em; opacity: .8; }
.cover .mid { position: absolute; left: 20mm; right: 25mm; top: 92mm; }
.cover .kicker { font-size: 10pt; letter-spacing: .22em; text-transform: uppercase; opacity: .85; }
.cover h1 { color: #fff; font-size: 38pt; margin: 4mm 0 5mm; letter-spacing: -.02em; }
.cover .sub { font-size: 14pt; opacity: .92; max-width: 150mm; line-height: 1.45; }
.cover .chips { display: flex; gap: 2.5mm; margin-top: 9mm; flex-wrap: wrap; }
.cover .chips span { border: 1px solid rgba(255,255,255,.45); border-radius: 99px; padding: 1.2mm 4mm; font-size: 9pt; }
.cover .shot { position: absolute; right: -14mm; bottom: 34mm; width: 132mm; border-radius: 4mm; box-shadow: 0 8mm 20mm rgba(0,0,0,.35); border: 1.2mm solid rgba(255,255,255,.9); }
.cover .phone { position: absolute; left: 20mm; bottom: 26mm; width: 44mm; border-radius: 6mm; border: 1.6mm solid #0d1726; box-shadow: 0 8mm 20mm rgba(0,0,0,.35); }
.cover .bottom { position: absolute; left: 20mm; right: 20mm; bottom: 10mm; display: flex; justify-content: space-between; font-size: 8.5pt; opacity: .85; }

/* document control & toc */
.page-title { font-size: 20pt; margin: 0 0 6mm; padding-bottom: 3mm; border-bottom: 2px solid #007a87; }
.meta-grid { display: grid; grid-template-columns: 45mm 1fr; border: 1px solid #d7dde4; border-radius: 2mm; overflow: hidden; margin-bottom: 7mm; }
.meta-grid div { padding: 2.2mm 3.5mm; border-bottom: 1px solid #e6eaef; }
.meta-grid div:nth-child(odd) { background: #f3f7f8; font-weight: 600; color: #004650; }
.meta-grid div:nth-last-child(-n+2) { border-bottom: 0; }
.toc { break-after: page; }
.toc ol { list-style: none; padding: 0; margin: 0; }
.toc li a { display: flex; align-items: baseline; gap: 2mm; color: #1f2a37; padding: 1.1mm 0; }
.toc li a .dots { flex: 1; border-bottom: 1px dotted #b8c2cc; transform: translateY(-1mm); }
.toc li a .pg { min-width: 8mm; text-align: right; font-variant-numeric: tabular-nums; color: #5b6678; }
.toc .l1 > a { font-weight: 600; color: #004650; margin-top: 2.5mm; font-size: 10.8pt; }
.toc .l2 > a { padding-left: 8mm; font-size: 9.6pt; }
.toc .num { color: #007a87; min-width: 9mm; display: inline-block; }

/* chapters */
.chapter { break-before: page; }
.chapter-head { display: flex; align-items: flex-end; gap: 5mm; margin: 0 0 7mm; padding: 7mm 7mm 6mm; border-radius: 3mm; background: linear-gradient(120deg, #e5f3f4, #f4fafa); border-left: 2.2mm solid #007a87; }
.chapter-head .n { font-size: 34pt; font-weight: 700; color: #007a87; line-height: .9; }
.chapter-head h1 { margin: 0; font-size: 21pt; }
.chapter-head p { margin: 1.5mm 0 0; color: #5b6678; font-size: 10pt; text-align: left; }
h2 { font-size: 14pt; margin: 8mm 0 3mm; color: #004650; break-after: avoid; }
h2 .num { color: #007a87; margin-right: 2.5mm; }
h3 { font-size: 11.2pt; margin: 5mm 0 2mm; break-after: avoid; }
.fig { margin: 4mm 0 5mm; break-inside: avoid; text-align: center; }
.fig img { width: 100%; border: 1px solid #d7dde4; border-radius: 2mm; box-shadow: 0 1mm 3mm rgba(13,23,38,.08); }
.fig.diagram svg { width: 100%; height: auto; }
figcaption { font-size: 8.6pt; color: #5b6678; margin-top: 2mm; text-align: center; }
figcaption b { color: #004650; }
.phones { display: flex; justify-content: center; gap: 7mm; margin: 4mm 0 5mm; break-inside: avoid; }
.phone { margin: 0; width: 52mm; text-align: center; }
.phones.n1 .phone { width: 60mm; }
.phone .frame { border: 1.6mm solid #0d1726; border-radius: 6mm; overflow: hidden; box-shadow: 0 1.5mm 4mm rgba(13,23,38,.18); background: #0d1726; }
.phone img { width: 100%; display: block; }
.steps { counter-reset: s; list-style: none; padding: 0; margin: 2mm 0 5mm; }
.steps li { counter-increment: s; display: flex; gap: 3mm; margin-bottom: 2mm; break-inside: avoid; }
.steps li::before { content: counter(s); flex: none; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: #007a87; color: #fff; font-weight: 600; font-size: 8.8pt; display: flex; align-items: center; justify-content: center; margin-top: .3mm; }
.list { margin: 1mm 0 5mm; padding-left: 5mm; }
.list li { margin-bottom: 1.2mm; }
.list li::marker { color: #007a87; }
.note { border-radius: 2mm; padding: 3mm 4mm; margin: 3mm 0 5mm; border: 1px solid; break-inside: avoid; font-size: 9.6pt; }
.note .note-t { font-weight: 600; margin-bottom: 1mm; }
.note.info { background: #eef7f8; border-color: #b7dde1; } .note.info .note-t { color: #00616b; }
.note.tip { background: #eef8f1; border-color: #bfe3cb; } .note.tip .note-t { color: #17753d; }
.note.warn { background: #fff6ea; border-color: #f2d2a4; } .note.warn .note-t { color: #9a5b00; }
.note.danger { background: #fdf0f0; border-color: #f0c2c3; } .note.danger .note-t { color: #b42328; }
.tbl { width: 100%; border-collapse: collapse; margin: 2mm 0 5mm; font-size: 9pt; break-inside: auto; }
.tbl th { background: #004650; color: #fff; text-align: left; padding: 2mm 2.5mm; font-weight: 600; }
.tbl td { padding: 1.8mm 2.5mm; border-bottom: 1px solid #e3e8ed; vertical-align: top; }
.tbl tr:nth-child(even) td { background: #f6f9fa; }
.tbl tr { break-inside: avoid; }
.tbl.center td:not(:first-child), .tbl.center th:not(:first-child) { text-align: center; }
.tbl.mono td:first-child, .tbl.mono td:nth-child(2) { font-family: Consolas, "Cascadia Mono", monospace; font-size: 8.4pt; }
.code { background: #0d1726; color: #e3eef0; border-radius: 2mm; padding: 3mm 4mm; font-family: Consolas, "Cascadia Mono", monospace; font-size: 8.4pt; line-height: 1.5; white-space: pre-wrap; break-inside: avoid; margin: 2mm 0 5mm; }
code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 8.8pt; background: #eef2f5; padding: .2mm 1.2mm; border-radius: 1mm; color: #8a1c3f; }
.ui { font-weight: 600; color: #004650; background: #e5f3f4; padding: .1mm 1.4mm; border-radius: 1mm; white-space: nowrap; }
kbd { font-family: Consolas, monospace; font-size: 8.4pt; border: 1px solid #c4ccd5; border-bottom-width: 2px; border-radius: 1mm; padding: 0 1.3mm; background: #fff; }
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 3.5mm; margin: 3mm 0 5mm; }
.card { border: 1px solid #d7dde4; border-radius: 2.5mm; padding: 3.5mm 4mm; break-inside: avoid; background: #fff; font-size: 9.4pt; }
.card .card-t { font-weight: 600; color: #004650; margin-bottom: 1mm; font-size: 10pt; }
.lead { font-size: 10.8pt; color: #33414f; }

/* back cover */
.back { page: back; break-before: page; height: 297mm; width: 210mm; background: #004650; color: #fff; position: relative; overflow: hidden; }
.back .inner { position: absolute; left: 20mm; right: 20mm; bottom: 26mm; }
.back svg.mark { width: 18mm; height: 18mm; }
.back h2 { color: #fff; font-size: 18pt; margin: 6mm 0 2mm; }
.back p { color: rgba(255,255,255,.85); text-align: left; max-width: 140mm; }
.back .rings { position: absolute; left: -120mm; top: -150mm; width: 400mm; height: 400mm; opacity: .12; }
.back .legal { margin-top: 10mm; padding-top: 5mm; border-top: 1px solid rgba(255,255,255,.25); font-size: 8.6pt; color: rgba(255,255,255,.75); }
`;

const RINGS = `<svg class="rings" viewBox="0 0 380 380"><g fill="none" stroke="#fff"><circle cx="190" cy="190" r="188" stroke-width="1.5"/><circle cx="190" cy="190" r="150" stroke-width="1.5"/><circle cx="190" cy="190" r="112" stroke-width="1.5"/><circle cx="190" cy="190" r="74" stroke-width="1.5"/><circle cx="190" cy="190" r="36" stroke-width="1.5"/></g></svg>`;

function render(c, pages) {
  figNo = 0;
  const chapters = c.chapters(h);
  const toc = [];
  let body = "";
  chapters.forEach((ch, i) => {
    const n = ch.appendix ? String.fromCharCode(65 + chapters.filter((x, j) => x.appendix && j < i).length) : String(i + 1 - chapters.filter((x, j) => x.appendix && j < i).length);
    const label = ch.appendix ? `${c.labels.appendix} ${n}` : `${c.labels.chapter} ${n}`;
    toc.push({ id: ch.id, level: 1, num: n, title: ch.title });
    body += `<section class="chapter"><div class="chapter-head"><div class="n">${n}</div><div><div style="font-size:8.5pt;letter-spacing:.18em;text-transform:uppercase;color:#007a87;font-weight:600">${label}</div><h1 id="${ch.id}">${ch.title}</h1>${ch.intro ? `<p>${ch.intro}</p>` : ""}</div></div>`;
    ch.sections.forEach((s, k) => {
      const sn = `${n}.${k + 1}`;
      toc.push({ id: s.id, level: 2, num: sn, title: s.title });
      body += `<h2 id="${s.id}"><span class="num">${sn}</span>${s.title}</h2>${s.html}`;
    });
    body += `</section>`;
  });
  body = body.replaceAll("{{FIG}}", c.labels.figure);
  const pg = (id) => (pages?.[id] ? String(pages[id]) : "00");
  const tocHtml = `<section class="toc page"><h1 class="page-title">${c.labels.contents}</h1><ol>${toc
    .map((t) => `<li class="l${t.level}"><a href="#${t.id}"><span><span class="num">${t.num}</span>${t.title}</span><span class="dots"></span><span class="pg">${pg(t.id)}</span></a></li>`)
    .join("")}</ol></section>`;
  const m = c.meta;
  const control = `<section class="page" style="break-after:page"><h1 class="page-title">${c.labels.control}</h1>
    <div class="meta-grid">${m.control.map(([k, v]) => `<div>${k}</div><div>${v}</div>`).join("")}</div>
    <h3>${c.labels.history}</h3>${h.table(c.labels.historyHead, m.history)}
    <h3>${c.labels.audience}</h3>${h.table(c.labels.audienceHead, m.audience)}
    ${h.note("info", c.labels.noticeTitle, m.notice)}</section>`;
  const cover = `<section class="cover">${RINGS}
    <div class="top">${LOGO_WHITE}<div><div class="brand">AB<i>i</i>TA</div><div class="org">RS AWAL BROS BOTANIA</div></div></div>
    <div class="mid"><div class="kicker">${m.kicker}</div><h1>${m.title}</h1><div class="sub">${m.subtitle}</div>
    <div class="chips">${m.chips.map((x) => `<span>${x}</span>`).join("")}</div></div>
    <img class="shot" src="${shotUrl("admin-dashboard")}"/><img class="phone" src="${shotUrl("staff-home")}"/>
    <div class="bottom"><span>${m.version}</span><span>© ${m.year} RS Awal Bros Botania | BTC-M Dev</span></div></section>`;
  const back = `<section class="back">${RINGS}<div class="inner">${LOGO_WHITE.replace("<svg", '<svg class="mark"')}
    <h2>ABiTA · Awal Bros Integrated Time &amp; Attendance</h2><p>${m.backText}</p>
    <div class="legal">© ${m.year} RS Awal Bros Botania | BTC-M Dev (<a style="color:#fff" href="https://btc-m.rashiiddsr.my.id">btc-m.rashiiddsr.my.id</a>)<br/>${m.legal}</div></div></section>`;
  return `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"/><title>${m.docTitle}</title><style>${CSS}</style></head><body>
    <div class="watermark"><div>ABiTA<small>RS AWAL BROS BOTANIA · ${m.watermark}</small></div></div>
    ${cover}<main>${control}${tocHtml}${body}</main>${back}</body></html>`;
}

/** Heading id -> page number, from the link annotations of the table of contents in a rendered PDF. */
function headingPages(pdf, ids) {
  const s = pdf.toString("latin1");
  const objPos = new Map();
  for (const m of s.matchAll(/(\d+) 0 obj/g)) objPos.set(Number(m[1]), m.index);
  const objText = (n) => {
    const at = objPos.get(n);
    return at == null ? "" : s.slice(at, s.indexOf("endobj", at));
  };
  // page order from the page tree
  const pages = [];
  const walk = (n) => {
    const t = objText(n);
    if (/\/Type\s*\/Pages/.test(t)) {
      const kids = /\/Kids\s*\[([^\]]*)\]/.exec(t)?.[1] ?? "";
      for (const k of kids.matchAll(/(\d+) 0 R/g)) walk(Number(k[1]));
    } else pages.push(n);
  };
  const root = Number(/\/Root (\d+) 0 R/.exec(s)?.[1]);
  walk(Number(/\/Pages (\d+) 0 R/.exec(objText(root))?.[1]));
  const pageOf = (ref) => pages.indexOf(ref) + 1;
  // named destinations (Skia writes them in a /Dests dictionary or a /Names tree)
  const dests = new Map();
  for (const m of s.matchAll(/\/([A-Za-z0-9_\-#.]+)\s*\[\s*(\d+) 0 R\s*\/XYZ/g)) dests.set(m[1].replace(/#([0-9a-fA-F]{2})/g, (_, x) => String.fromCharCode(parseInt(x, 16))), pageOf(Number(m[2])));
  for (const m of s.matchAll(/\(([^)]+)\)\s*\[\s*(\d+) 0 R\s*\/XYZ/g)) dests.set(m[1], pageOf(Number(m[2])));
  const out = {};
  for (const id of ids) if (dests.has(id)) out[id] = dests.get(id);
  return out;
}

const FOOTER = (c) => `<div style="width:100%;font-family:'Segoe UI',sans-serif;font-size:7.2pt;color:#7a8696;padding:0 18mm;display:flex;justify-content:space-between;align-items:center">
  <span>© ${c.meta.year} RS Awal Bros Botania | BTC-M Dev · ${c.meta.classification}</span><span>${c.labels.page} <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
const HEADER = (c) => `<div style="width:100%;font-family:'Segoe UI',sans-serif;font-size:7.2pt;color:#7a8696;padding:0 18mm;display:flex;justify-content:space-between;align-items:center">
  <span style="display:flex;align-items:center;gap:6px"><span style="display:inline-block;width:11px;height:11px">${LOGO.replace("<svg", '<svg width="11" height="11"')}</span><b style="color:#004650">ABiTA</b> · ${c.meta.docTitle}</span><span>${c.meta.version}</span></div>`;

async function build(lang, browser) {
  const c = (await import(pathToFileURL(path.join(DIR, "content.mjs")).href)).default(lang);
  const tmp = path.join(DIR, `.build-${lang}.html`);
  const out = path.join(OUT_DIR, FILES[lang]);
  const page = await browser.newPage({ width: 794, height: 1123 });
  const print = { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: HEADER(c), footerTemplate: FOOTER(c), generateDocumentOutline: true, generateTaggedPDF: true };
  let pages = null;
  for (let pass = 1; pass <= 2; pass++) {
    fs.writeFileSync(tmp, render(c, pages));
    await page.goto(pathToFileURL(tmp).href, 600);
    await page.eval("document.fonts.ready.then(() => true)");
    await page.pdf(out, print);
    if (pass === 1) {
      const ids = c.chapters(h).flatMap((ch) => [ch.id, ...ch.sections.map((s) => s.id)]);
      pages = headingPages(fs.readFileSync(out), ids);
      const missing = ids.filter((i) => !pages[i]);
      if (missing.length) console.warn(`  ! no page found for: ${missing.join(", ")}`);
    }
  }
  if (!process.env.KEEP_HTML) fs.rmSync(tmp, { force: true });
  const size = (fs.statSync(out).size / 1024 / 1024).toFixed(1);
  console.log(`  ✓ ${path.relative(ROOT, out)} (${size} MB)`);
}

const langs = process.argv[2] ? [process.argv[2]] : ["id", "en"];
const browser = await launch({ port: 9334 });
try {
  for (const l of langs) await build(l, browser);
} finally {
  await browser.close();
}
