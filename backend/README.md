# ABiTA — backend (API)

Face-verified attendance API for RS Awal Bros Botania: **NestJS 12 + Drizzle ORM + MySQL**, ONNX face verification (YuNet + SFace), Swagger.
Self-contained: configuration, `.env`, dependencies, and tests live in this folder. The frontend (the `../frontend` folder) calls the API
directly at `/api/v1`; allowed frontend origins = `PUBLIC_APP_URL` (+ `CORS_ORIGINS`); localhost is always allowed during development.

| URL | Contents |
|---|---|
| `http://localhost:3001/api/v1` | API |
| `http://localhost:3001/api/docs` | Documentation (Swagger UI); JSON at `/api/docs/openapi.json` |
| `http://localhost:3001/api/v1/health` | Status (database & face models) |

## Running (development)

Requirements: **Node.js 22+** and **XAMPP** (MySQL) at `C:\xampp`.

```bash
npm run dev
```

(Windows: double-click `dev.cmd`.) This command: creates `.env` from `.env.example` (random JWT_SECRET) if it doesn't exist yet,
runs `npm install` if needed, starts XAMPP's MySQL, creates the database + tables + the default HR Admin account if empty, checks the face models
and ports, then starts the API in *watch* mode (code changes → reloaded). `npm run dev -- --check` = checks only.

## Structure

```
backend/
├── .env / .env.example   configuration (database, JWT, attendance, face, logging, Web Push)
├── src/
│   ├── main.ts           bootstrap (helmet, validation, Swagger, database check)
│   ├── modules/          controllers per feature (auth, me, presence, admin, hr, console, schedule, reports, ...)
│   ├── domain/           business rules: attendance, schedules, requests, face (domain/face), push, email
│   ├── db/               Drizzle schema + ensure.ts (automatic table changes on start)
│   ├── core/             config, auth, time (WIB), storage, rate limiting
│   └── shared/           API contract: zod schemas (body validation & Swagger) + response types
├── scripts/              dev.mjs, seed.ts (test accounts), build-cpanel.mjs
├── test/                 integration tests (abita_test database)
├── models/               ONNX face models
└── storage/              attendance photos, avatars, doctor's note (SKD) attachments, documents (do not delete)
```

`src/shared` is also copied to `../frontend/shared` (types only). When the API contract changes, update both.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | environment checks + API in watch mode |
| `npm run build` / `npm start` | build to `dist/` / run the build (`dist/main.js`) |
| `npm run typecheck` | type check |
| `npm test` | integration tests (`abita_test` database, never touches `abita`) |
| `npm run db:push` | sync the table structure with `src/db/schema.ts` |
| `npm run db:seed` | default HR Admin account `adminsdm@gmail.com` / `adminsdm123` if it doesn't exist yet |
| `npm run db:seed -- --reset` | **empties ALL data** (attendance, accounts, logs, settings), then creates only the default account |
| `npm run db:seed:demo` | + sample data (office, units, test accounts, shifts, schedules); used by the automated tests |
| `npm run build:cpanel` | cPanel hosting upload package, see `DEPLOY-CPANEL.md` |

## Logging

Format `time LEVEL [area] message`, controlled by `LOG_LEVEL`, `LOG_REQUESTS` (`errors` | `all` | `off`), `LOG_FORMAT` (`text` | `json`) in `.env`.
