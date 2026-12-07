# Backend (API) on cPanel hosting

The backend and frontend are independent. The frontend calls the backend directly at the `API_URL` address (see
`frontend/DEPLOY-CPANEL.md`), so the two can live on different subdomains or servers.

| Layout | Frontend | Backend (this folder) | Backend `.env` |
|---|---|---|---|
| **Separate subdomains** (recommended) | `https://abita.domain.com` | `https://abita-api.domain.com` | `PUBLIC_APP_URL=https://abita.domain.com` |
| Single domain | `https://domain.com/staff`, `/admin` | `https://domain.com/api` | `PUBLIC_APP_URL=https://domain.com` |
| Different domains | `https://abita.com` | `https://other-api.net` | + `COOKIE_SAMESITE=none` (see Notes) |

Subdomains may be on different servers; what matters is a single parent domain (`*.domain.com`).

Hosting requirements: **Setup Node.js App** (CloudLinux) with Node.js **20 or 22**, SSL enabled, RAM ≥ 1 GB,
64-bit Linux with glibc ≥ 2.28 (e.g. CloudLinux 8) for onnxruntime & sharp.

## 1. Package

```bash
npm run build:cpanel
```

Output in `deploy/cpanel/`: **`abita-api.zip`** (one zip for both the first install and updates) and `database.sql`
(first install only). `-- --no-db` = without `database.sql`, `-- --schema-only` = table structure only.

The zip does not include `.env` (only `.env.example`), so re-extracting it never overwrites `.env` and `storage/` on the server.

## 2. Database

cPanel › **MySQL Database Wizard** (database + user, ALL PRIVILEGES) › **phpMyAdmin** › Import `database.sql`.

## 3. API

1. Subdomain: cPanel › **Domains** › create `abita-api.domain.com` (SSL is automatic via AutoSSL).
2. **File Manager**: an `abita-api` folder in home (outside `public_html`), upload `abita-api.zip`, **Extract**.
3. Copy `.env.example` to `.env` (once, on the first install; `JWT_SECRET` is already randomly generated), then fill in:
   ```ini
   DATABASE_URL=mysql://USER:PASSWORD@localhost:3306/DATABASE_NAME
   PUBLIC_APP_URL=https://abita.domain.com
   ```
   Special characters in the database password are written as `@` → `%40`, `#` → `%23`. `PUBLIC_APP_URL` = the frontend address.
4. **Setup Node.js App** › Create: Node.js 22 · **Production** · root `abita-api` · Application URL
   `abita-api.domain.com` (leave the path empty; single-domain layout: `domain.com` + `api`) · startup `app.js`
   › Create › **Run NPM Install** › **Restart**.
5. Check `https://abita-api.domain.com/api/v1/health` → `"status":"ok"`. Error log: `abita-api/stderr.log`.

## 4. Cron to keep the API awake

cPanel puts Node apps to sleep when idle; while asleep, scheduled jobs (check-out reminders, password emails)
stop too. cPanel › **Cron Jobs** › Common Settings *Once Per Five Minutes* (`*/5 * * * *`), Command:

```bash
curl -fsS https://abita-api.domain.com/api/v1/health > /dev/null
```

## Updating

`npm run build:cpanel -- --no-db`, upload the same `abita-api.zip` to the `abita-api` folder › **Extract** (overwrite) ›
Setup Node.js App › **Run NPM Install** (if dependencies changed) › **Restart**. `.env` and `storage/` stay safe;
new tables are created automatically when the API starts.

## Notes

- **More than one frontend address**: add them to `CORS_ORIGINS` (comma-separated). Requests from other addresses are rejected (403).
- **Different domains** (not subdomains): `COOKIE_SAMESITE=none`. Safari/iPhone often blocks cross-site cookies,
  so the staff app on iPhone may fail to sign in; use the subdomain layout when possible.
- **Single process**: real-time notifications and sign-in attempt limits are kept in process memory. Passenger runs
  the Node app as a single process; if the hosting runs several, scheduled jobs still run in only one
  process (MySQL lock), and the log says `Another API process uses this database`.
- `storage/` holds attendance photos, doctor's note (SKD) attachments, and documents (the **Dokumen** (Documents) menu): include it in backups (cPanel › Backup).
