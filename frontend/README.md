# ABiTA — frontend

Two Vite + React + TanStack Router apps, served by one server (`server.mjs`) at **http://localhost:3000**.
The browser calls the backend directly at `API_URL` (`.env`), without a proxy, so the frontend and backend can be on different subdomains or servers.

| Path | App | Folder |
|---|---|---|
| `/staff` | Staff app (PWA: installable to the home screen, push notifications) | `staff/` |
| `/admin` | Dashboard for HR Admins & Unit Heads (typed in manually) | `admin/` |

Self-contained: configuration, `.env`, and dependencies live in this folder.

## Running (development)

Start the backend first (`npm run dev` in the `backend` folder), then in this folder:

```bash
npm install   # once
npm run dev
```

(Windows: double-click `dev.cmd`.) Edit a page → it reloads immediately (hot reload).
The port and backend address are set in `.env` (`WEB_PORT`, `API_URL=http://localhost:3001`; example in `.env.example`).
`API_URL` is baked in at build time: for hosting, put it in `.env.production` and run `npm run build` again.

## Structure

```
frontend/
├── .env / .env.example   WEB_PORT, API_URL (.env.production: hosting API_URL)
├── vite.shared.ts        API_URL -> code, Content-Security-Policy in index.html
├── server.mjs            :3000 server (dev: Vite middleware; --prod: serves dist/), 404 page
├── admin/                dashboard: src/routes (routes = files), src/components, vite.config.ts
├── staff/                staff app (PWA): src/routes, src/pages, public/ (manifest, icons, push-sw.js)
├── shared/               API contract types (copy of backend/src/shared; update both when the contract changes)
├── brand/                logo & icon generator (npm run icons)
└── scripts/build-cpanel.mjs
```

File-based routing (TanStack Router): `staff/src/routes/_auth/_tabs/dashboard.tsx` → `/staff/dashboard`.
`src/routeTree.gen.ts` is generated automatically; don't edit it. Folders starting with `_` = layouts without a URL segment; `$id` = parameter.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | development server on :3000 |
| `npm run build` / `npm start` | typecheck + build to `dist/` / serve the build |
| `npm run typecheck` · `npm run lint` | type check · ESLint |
| `npm run icons` | regenerate icons from `brand/*.svg` |
| `npm run build:cpanel` | cPanel hosting upload package, see `DEPLOY-CPANEL.md` |

The camera, location, app install, and push notifications on phones require **HTTPS** (hosting with SSL). On a computer,
`localhost` already counts as secure. Push notifications are only active in the build/hosted version (the service worker is not installed during `npm run dev`).
