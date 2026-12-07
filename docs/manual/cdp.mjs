/**
 * Minimal Chrome DevTools Protocol client for the manual tooling (screenshots and PDF rendering).
 * Drives any installed Chromium browser (Brave, Chrome, Edge) in headless mode; no npm packages needed.
 * Set BROWSER=<path to the browser executable> if it is not found automatically.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CANDIDATES = [
  process.env.BROWSER,
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  `${process.env.LOCALAPPDATA}/BraveSoftware/Brave-Browser/Application/brave.exe`,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/brave-browser",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

export function findBrowser() {
  const hit = CANDIDATES.find((p) => p && fs.existsSync(p));
  if (!hit) throw new Error("No Chromium browser found. Set BROWSER to the path of Brave, Chrome or Edge.");
  return hit;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Starts a headless browser and returns a connected CDP client. */
export async function launch({ port = 9333, args = [] } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "abita-manual-"));
  const proc = spawn(
    findBrowser(),
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-features=Translate,BraveRewards,BraveNews",
      "--hide-scrollbars",
      "--font-render-hinting=none",
      ...args,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let wsUrl;
  for (let i = 0; i < 100 && !wsUrl; i++) {
    try {
      wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl;
    } catch {
      await sleep(150);
    }
  }
  if (!wsUrl) throw new Error("The browser did not start (DevTools endpoint not reachable).");
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(`${msg.error.message} ${msg.error.data ?? ""}`)) : resolve(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  /** A tab in its own browser context (own cookies), with helpers. */
  async function newPage({ width = 1440, height = 900, scale = 1, mobile = false } = {}) {
    const { browserContextId } = await send("Target.createBrowserContext", { disposeOnDetach: true });
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    const inflight = new Map();
    const ignored = new Set(); // long-lived streams (server-sent events) never finish loading
    let lastActivity = Date.now();
    listeners.add((msg) => {
      if (msg.sessionId !== sessionId || !msg.method?.startsWith("Network.")) return;
      const p = msg.params ?? {};
      if (msg.method === "Network.requestWillBeSent" && (/\/events(\?|$)/.test(p.request.url) || p.request.url.startsWith("data:"))) ignored.add(p.requestId);
      if (ignored.has(p.requestId)) return;
      if (msg.method === "Network.requestWillBeSent") inflight.set(p.requestId, true);
      if (msg.method === "Network.loadingFinished" || msg.method === "Network.loadingFailed") inflight.delete(p.requestId);
      lastActivity = Date.now();
    });
    await s("Page.enable");
    await s("Runtime.enable");
    await s("Network.enable");
    await s("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
    if (mobile) {
      await s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await s("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
    }
    await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
    await s("Emulation.setTimezoneOverride", { timezoneId: "Asia/Jakarta" });

    const page = {
      send: s,
      browserContextId,
      async idle(quietMs = 700, maxMs = 15000) {
        const start = Date.now();
        while (Date.now() - start < maxMs) {
          if (!inflight.size && Date.now() - lastActivity > quietMs) return;
          await sleep(100);
        }
      },
      async goto(url, settle = 500) {
        await s("Page.navigate", { url });
        await sleep(300);
        await page.idle();
        await sleep(settle);
      },
      async eval(expression) {
        const r = await s("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      },
      async click(selector, settle = 500) {
        const ok = await page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.scrollIntoView({block:"center"}); el.click(); return true; })()`);
        if (!ok) throw new Error(`Element not found: ${selector}`);
        await page.idle(400);
        await sleep(settle);
      },
      async shot(file, { full = false, format = "jpeg", quality = 88 } = {}) {
        let params = { format, quality: format === "jpeg" ? quality : undefined };
        if (full) {
          const h = await page.eval("Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)");
          params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(h, 4000), scale: 1 } };
        }
        const { data } = await s("Page.captureScreenshot", params);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(data, "base64"));
      },
      async pdf(file, options) {
        const { data } = await s("Page.printToPDF", options);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(data, "base64"));
      },
    };
    return page;
  }

  async function close() {
    try {
      await send("Browser.close");
    } catch {
      /* already closed */
    }
    ws.close();
    proc.kill();
    await sleep(300);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }

  return { send, newPage, close };
}
