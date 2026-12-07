# ABiTA user manual

Source of the user manual PDFs opened from the dashboard's help button (book icon, top right):

| Output | Language |
|---|---|
| `frontend/admin/public/docs/ABiTA-Panduan-Pengguna.pdf` | Indonesian |
| `frontend/admin/public/docs/ABiTA-User-Manual.pdf` | English |

| File | Purpose |
|---|---|
| `content.mjs` | The manual text, written once for both languages: `L("indonesian", "english")` |
| `diagrams.mjs` | Inline SVG diagrams (architecture, check-in flow, approval flow) |
| `build.mjs` | Renders the PDFs: cover, document control, table of contents with page numbers, watermark, header/footer |
| `capture.mjs` | Takes the screenshots in `shots/` from a running app with showcase data |
| `cdp.mjs` | Small Chrome DevTools Protocol client; drives a local Brave, Chrome or Edge (set `BROWSER` if not found) |

No npm packages are needed: the tools use Node 22+ and an installed Chromium browser.

## Rebuild the PDFs (text changes only)

```bash
node docs/manual/build.mjs        # both languages
node docs/manual/build.mjs en     # one language
```

## Retake the screenshots

1. Create a separate database whose name ends in `_showcase` and fill it (never use the real database):
   ```bash
   cd backend
   # PowerShell: $env:DATABASE_URL="mysql://root:@127.0.0.1:3306/abita_showcase"
   DATABASE_URL=mysql://root:@127.0.0.1:3306/abita_showcase npx drizzle-kit push --config drizzle.config.ts --force
   DATABASE_URL=mysql://root:@127.0.0.1:3306/abita_showcase npm run db:seed:showcase
   ```
2. Start the API on that database (`npm run build`, then `node dist/main.js` with the same `DATABASE_URL`;
   add `GOOGLE_CLIENT_ID=<any value>` to show the Google button) and the frontend (`cd frontend && node server.mjs`).
3. `node docs/manual/capture.mjs` (all) or `node docs/manual/capture.mjs staff-home admin-dashboard` (some).
4. `node docs/manual/build.mjs`.

The check-in screens depend on the time of day: the staff account needs a shift whose check-in window is open.
