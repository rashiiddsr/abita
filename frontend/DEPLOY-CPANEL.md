# Frontend on cPanel hosting

Frontend = static files (`/staff` and `/admin`). The browser calls the backend directly at `API_URL`, so the frontend can be on a
different subdomain or server from the backend. Install the backend first (`backend/DEPLOY-CPANEL.md`).

## 1. Set the backend address, then build the package

`API_URL` is baked into the files at build time: **rebuild every time it changes**. To keep `.env` for local use, put the production
address in `.env.production` (used automatically by `npm run build`):

```ini
# .env.production
API_URL=https://abita-api.domain.com
```

```bash
npm run build:cpanel
```

Output: `deploy/cpanel/public_html.zip` (`staff/`, `admin/`, `.htaccess`, `404.html`).

## 2. Upload

1. Frontend subdomain (e.g. `abita.domain.com`) or the main domain: **File Manager** › its document root
   (e.g. `public_html` or `abita.domain.com/`) › upload `public_html.zip` › **Extract**.
2. Open `https://abita.domain.com/staff` (staff) and `/admin` (HR Admin / Unit Head).
3. In the backend `.env`, `PUBLIC_APP_URL` must be this frontend's address (`https://abita.domain.com`).

`.htaccess` forces HTTPS, redirects `/` to `/staff/`, and sends page URLs to their app's `index.html`.
The content security policy (CSP) is already embedded in `index.html`: pages may only load files from this site,
the backend (`API_URL`), ArcGIS maps, and Google Fonts.

## Troubleshooting

| Symptom | Cause |
|---|---|
| Still calling `domain-frontend/api/v1` | not rebuilt after changing `API_URL` |
| "Tidak bisa terhubung ke server" (Cannot connect to the server) / CORS in the console | the backend's `PUBLIC_APP_URL` / `CORS_ORIGINS` doesn't exactly match the frontend address (https, no trailing `/`) |
| Sign-in succeeds but immediately signs out again | frontend & backend are on different parent domains: use subdomains, or `COOKIE_SAMESITE=none` in the backend |

## Updating

`npm run build:cpanel`, upload & extract `public_html.zip` (overwrite).
