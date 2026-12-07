/**
 * Shared Vite configuration for /admin and /staff:
 * - API_URL (.env; .env.production during build): backend URL called directly by the browser.
 * - The Content-Security-Policy is injected into index.html at build time so it applies on any server.
 */
import crypto from "node:crypto";
import { loadEnv, type Plugin } from "vite";

export const FRONTEND_DIR = import.meta.dirname;

/** Backend URL without a trailing slash, e.g. "https://api.example.com". An empty string means the same origin. */
export function apiUrl(mode: string): string {
  const raw = (loadEnv(mode, FRONTEND_DIR, "").API_URL ?? "").trim();
  if (!raw) return "";
  try {
    new URL(raw);
  } catch {
    throw new Error(`Invalid API_URL in the frontend .env: "${raw}" (example: https://api.domain.com)`);
  }
  return raw.replace(/\/+$/, "").replace(/\/api(\/v1)?$/, ""); // a trailing /api or /api/v1 is normalized away
}

/** CSP: own origin, backend (API_URL), ArcGIS map tiles, and Google Fonts; inline scripts are allowed via hash. */
export function csp(api: string): Plugin {
  const backend = api ? new URL(api).origin : "";
  const gsi = "https://accounts.google.com/gsi/"; // Sign in with Google (Google Identity Services)
  return {
    name: "abita-csp",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
        const policy = {
          "default-src": ["'self'"],
          "script-src": ["'self'", "'wasm-unsafe-eval'", ...inline, `${gsi}client`], // WebAssembly for MediaPipe
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", `${gsi}style`],
          "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
          "img-src": ["'self'", "data:", "blob:", backend, "https://server.arcgisonline.com"],
          "connect-src": ["'self'", backend, gsi],
          "frame-src": ["'self'", backend, gsi], // PDF attachment preview
          "media-src": ["'self'", "blob:"],
          "worker-src": ["'self'", "blob:"],
          "manifest-src": ["'self'"],
          "object-src": ["'none'"],
          "base-uri": ["'self'"],
          "form-action": ["'self'"],
        };
        const content = Object.entries(policy)
          .map(([k, v]) => `${k} ${v.filter(Boolean).join(" ")}`)
          .join("; ");
        return html.replace(/<head>/, `<head>\n    <meta http-equiv="Content-Security-Policy" content="${content}" />`);
      },
    },
  };
}
