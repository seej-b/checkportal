**Idioma / Language:** [🇪🇸 Español](README.md) | [🇺🇸 English](README.en.md)

# CheckPortal — IT Peripheral Diagnostic Suite

> **Centralized web platform to diagnose headsets, keyboards and mice in a single controlled environment.**  
> Replaces generic online testers and manual Windows settings with a professional, auditable, time-stamped workflow.

[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20Vite%205%20%7C%20Express%204%20%7C%20SQLite-blue?style=flat-square)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()
[![Demo](https://img.shields.io/badge/Demo-Vercel-black?style=flat-square)](https://checkportal.vercel.app)

---

## 1. Problem Statement

IT teams waste time debugging peripheral inventory failures — headset false contacts, sticky keys, ghosting, double-click hardware faults and unstable USB drivers — across multiple generic sites and Windows dialogs. Failures are physical (cable micro-disconnects), logical (rollover, stuck keys) and connectivity-related (generic vs vendor drivers).

**CheckPortal solves it by:**

- Detecting connected hardware with native browser APIs (`MediaDevices`, `WebHID`, `WebUSB`) and exposing VID:PID.
- Running reproducible audio, keyboard and mouse tests with immediate visual feedback (Green = PASS, Red = FAIL, Amber = WARN).
- Recording evidence in a centralized, exportable log with timestamps.
- Optionally filing a disposal checkout in **Snipe-IT** via a secure backend proxy (token never leaves the server).

Design principle: **System / IT Dashboard in Dark Mode**, strict verdict colors, accessible components and audit-ready logs.

---

## 2. Features

### Core & Device Detection

- `MediaDevices.enumerateDevices()` + `devicechange` live monitoring for false contacts.
- WebHID / WebUSB (where supported): device name, manufacturer, `VID:PID` to spot generic drivers.
- `LogConsole` — timestamped console (`[10:15:33] [usb] Falso contacto detectado`), levels `info / success / warn / error`, pause/copy/clear, 500-line circular buffer, export to `.txt`.
- Hot-plug session lifecycle (`useDeviceSession`): `devicechange` + `connect`/`disconnect`; disconnect mid-test shows banner; new device increments `generation` and isolates state.

### Headset / Audio — `/diademas`

- **Microphone:** real-time VuMeter 0–100% (RMS + `AnalyserNode` + `requestAnimationFrame`). **MUTE test** requires <2% for 1 s with physical mute button — PASS/FAIL.
- **Speakers:** `ToneGenerator` 440 Hz — Left (`-1`), Right (`+1`), sweep L→R via `StereoPannerNode` with mono fallback.
- **Cable:** `CableStabilityMonitor` 15 s + global monitoring.
- **Verdict:** mic + MUTE + L/R + cable → **APTO / CON OBSERVACIONES / RECHAZADO**.
- **Disposal:** brand select + 2-step confirmation + `POST /api/baja` with session logs.

### Keyboard — `/teclados`

- **Virtual matrix** (~100 keys, ES layout): Grey pending · Blue pressed · Green tested OK · Red stuck.
- **Rollover:** live N-Key current/max + tested/pending coverage.
- **Stuck detection:** missing `keyup` for 5 s or `e.repeat` x30 → alert + `error` log.
- **Protected keys** `F1–F12`, `Tab`/`Space`/`Meta`/`Alt`/`Menu`/`Escape` captured in `capture` phase with `preventDefault()` (outside `textarea`/`input`) — no help reload or Start menu.
- **Cable:** `devicechange` HID/USB + 15 s monitor + free-type textarea.
- **Verdict:** coverage %, max N-Key, stuck count.

### Mouse — `/ratones`

- **Click pads:** strict per-button validation `e.button` (L=0, Middle=1, R=2, M4=3, M5=4); wrong pad shows WARN without marking.
- **Double-click:** interval ms exact, FAIL if <50 ms + history + fail counter.
- **Drag & Hold:** hold block A→B without releasing; premature drop = FAIL (micro-switch).
- **Tracking:** free-draw canvas, jump >60 px, distance, quick clear.
- **Wheel:** expanded zone with page scroll locked, UP/DOWN arrows + velocity bar.
- **Scroll quality:** chat simulator + stability `(1 − inverted/total) × 100` with debounce (2+ consecutive opposite pulses, sample >20 for FAIL); >95% Fluid PASS, 85–95% Jumps WARN, <85% Encoder FAIL.
- **Text selection drag:** 3 real paragraphs; drop while held = FAIL.
- **Verdict:** metric table + strict cascade (any FAIL → RECHAZADO).

### Auth, Users & Snipe-IT

- **Auth:** SQLite `better-sqlite3` WAL (`DB_PATH` `/app/data/checkportal.db` in Docker, `./data/checkportal.db` locally) + JWT 8 h httpOnly `cp_session`. `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` + `no-store` headers. Frontend `/login` (Dark) + `ProtectedRoute`.
- **Users:** `GET /api/users`, `POST /api/users`, `DELETE /api/users/:id` (403 `SELF_DELETE`), `PATCH /api/users/:id/password`. UI at `/usuarios` (table, create modal, reset `Key` button with eye toggle).
- **Snipe-IT proxy:** token lives only in `server/` (never `VITE_*`). `GET /api/health`, `GET /api/config` (brands without secrets), `POST /api/baja {brandKey, diagnosticLogs?}` → `POST {SNIPE_BASE_URL}/accessories/{id}/checkout` with 12 s `AbortController`, 401/404/422/504 mapped.

### Demo Mode (Vercel)

When `DEMO_MODE=true` or running on Vercel (`VERCEL=1`) without a writable DB, the server switches to **in-memory storage** and **mocks Snipe-IT checkout** so all diagnostic tests work 100% without `500` errors. Docker/SQLite remains untouched when `DEMO_MODE=false`.

Frontend additionally falls back to `localStorage` mock login (`admin / CheckPortal2026!`) if the API is unreachable — ideal for a static-only deployment.

> **Project status — v1.0.0 & Snipe-IT scope:** This is the first functional version (`v1.0.0`), intended as an evolutive base open to future improvements and integrations. The **Snipe-IT integration is fully optional** — it depends on whether the organization/user uses that inventory system — and currently works as an initial/basic connection (`POST /api/baja` checkout) that can be extended per environment needs.

---

## 3. Tech Stack & Architecture

```
Browser (Chrome/Edge, secure context: localhost or HTTPS)
  → http://localhost:8082  (or https://your-domain.example.local)
  → Express (serves dist/ SPA + /api/*)
  → Snipe-IT API v1 (backend only)
```

| Layer | Technology |
|---|---|
| SPA | React 18 + TypeScript strict + Vite 5 + React Router 6 |
| Styles | Tailwind CSS v3 (`darkMode: class`), semantic `verdict` tokens, `lucide-react` |
| Backend | Node.js 20 + Express 4 + Helmet + CORS + Morgan + dotenv |
| Auth & Store | `better-sqlite3` + `bcryptjs` + `jsonwebtoken` (+ in-memory demo fallback) |
| Deploy | Dockerfile multi-stage, `docker-compose.yml`, `vercel.json` + `api/index.ts` |

```
checkportal/
├── src/
│   ├── app/ (router, layout/AppShell/Sidebar/Topbar, providers/Log + Auth)
│   ├── shared/ (components/Button/Badge/TestCard/LogConsole, hooks, lib, types)
│   ├── features/ (core-devices, headset, keyboard, mouse, dashboard, admin, auth)
│   └── styles/
├── server/ (index, config, routes/*, services/snipeit, db/*, middleware)
├── api/ (index.ts — Vercel serverless entry re-exporting Express app)
├── public/ (icons, manifest)
├── nginx/default.conf (reference reverse-proxy example)
├── Dockerfile, docker-compose.yml, vercel.json
└── dist/ (Vite) + dist-server/ (tsc) — generated on build
```

Clean-code conventions: files ≤150 lines, SRP, `useXTest` hooks without JSX, pure evaluators (`*Evaluator.ts`), `Verdict = pass | fail | warn | idle | testing`.

---

## 4. Quick Start

### Prerequisites

- Node.js ≥20, npm
- Chrome/Edge latest (WebHID/WebUSB/Mic require secure context: `localhost` or HTTPS)

### Local (Vite + Express)

```bash
cp .env.example .env
# Edit .env: set JWT_SECRET (>=32 chars), SNIPE_* if you use Snipe-IT, ADMIN_*

npm install

# Terminal 1 — Vite dev (http://localhost:5178, proxy /api → :5055)
npm run dev

# Terminal 2 — Express with reload (http://localhost:5055)
npm run server:dev
```

Open http://localhost:5178, log in with `admin / CheckPortal2026!` (or your `.env` values).

Scripts:

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run server:dev` | `tsx --watch server/index.ts` |
| `npm run typecheck` / `typecheck:server` | `tsc --noEmit` client / server |
| `npm run build` | `vite build` → `dist/` + `tsc -p tsconfig.server.json` → `dist-server/` |
| `npm start` | `node dist-server/index.js` (serves SPA + API) |

### Docker

The app listens on `PORT=5055` **inside** the container; compose publishes `8082`:

```yaml
ports:
  - "${HOST_PORT:-8082}:${PORT:-5055}"
```

```bash
cp .env.example .env
docker compose build --pull
docker compose up -d --remove-orphans
docker compose logs --tail=100 checkportal
# → http://localhost:8082  — health: http://localhost:8082/api/health
```

The helper script does `git pull` + rebuild:

```bash
chmod +x update.sh
./update.sh
```

### Vercel (Demo Live)

1. Import the repo on [vercel.com](https://vercel.com/new).
2. Vercel auto-detects `framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`.
3. `vercel.json` rewrites `/api/*` to the serverless function `api/index.ts` and all other routes to `index.html`.
4. On Vercel, `VERCEL=1` triggers **demo mode** automatically — no DB/Snipe-IT required, diagnostics run 100% client-side.
5. Set `VITE_DEMO_MODE=true` (Build Env) to enable the frontend `localStorage` fallback and show demo credentials on `/login`.
6. Optional production env vars on Vercel dashboard: `JWT_SECRET`, `SNIPE_BASE_URL`, `SNIPE_API_TOKEN`, etc. — demo mode remains if you leave them empty.

Local Vercel preview:

```bash
npm i -g vercel
vercel dev
```

---

## 5. Environment Variables

Copy `.env.example` → `.env`. Key vars:

```env
PORT=5055
HOST_PORT=8082
NODE_ENV=production

VITE_API_BASE=
VITE_APP_NAME=CheckPortal
VITE_DEMO_MODE=false

JWT_SECRET=change-me-to-at-least-32-random-characters
ADMIN_USERNAME=admin
ADMIN_PASSWORD=CheckPortal2026!
DB_PATH=/app/data/checkportal.db

DEMO_MODE=false

SNIPE_BASE_URL=https://your-snipeit.example.com/api/v1
SNIPE_API_TOKEN=your_token_here
SNIPE_BAJAS_USER_ID=45
ACCESSORY_LOGITECH_ID=1
ACCESSORY_JABRA_ID=2
ACCESSORY_PLANTRONICS_ID=3
ACCESSORY_GENERICAS_ID=4
```

- `VITE_*` = public (bundled into JS). Everything `SNIPE_*` / `JWT_SECRET` stays backend-only.
- `DEMO_MODE=true` → in-memory store + mocked Snipe-IT; SQLite is ignored. Keep `false` for Docker/local.

---

## 6. API Reference

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ status, uptime, demo }` |
| `GET` | `/api/config` | — | `{ brands: [{ key, accessoryId }] }` (no secrets) |
| `POST` | `/api/auth/login` | — | `{ username, password }` → `cp_session` cookie (JWT 8 h) |
| `GET` | `/api/auth/me` | cookie/Bearer | Current user |
| `POST` | `/api/auth/logout` | cookie | Clears cookie |
| `GET` | `/api/users` | JWT | List users |
| `POST` | `/api/users` | JWT | Create user |
| `DELETE` | `/api/users/:id` | JWT | Delete user (blocks self) |
| `PATCH` | `/api/users/:id/password` | JWT | Reset password |
| `POST` | `/api/baja` | JWT | Checkout accessory as failed (or `[Demo]` mocked) |

All `/api/*` responses are JSON `{ ok, error, code }` with `Cache-Control: no-store` and never HTML on error.

---

## 7. Screenshots

> Placeholder — replace with your own captures (`docs/screenshots/`).

| Screenshot | Path |
|---|---|
| Dashboard (4 pillars + cable monitor) | `docs/screenshots/dashboard.png` |
| Headset — VuMeter & ToneGenerator | `docs/screenshots/headset.png` |
| Keyboard — Matrix & Rollover | `docs/screenshots/keyboard.png` |
| Mouse — ClickPads, DragHold, Tracking, Wheel | `docs/screenshots/mouse.png` |
| LogConsole & DiagnosticSummary | `docs/screenshots/log.png` |
| Login & Users admin | `docs/screenshots/auth.png` |

```md
## Capturas de pantalla
![Dashboard](docs/screenshots/dashboard.png)
![Headset](docs/screenshots/headset.png)
![Keyboard](docs/screenshots/keyboard.png)
![Mouse](docs/screenshots/mouse.png)
```

---

## 8. Nginx Reference

`nginx/default.conf` is a **reference only**. CheckPortal does not configure the global Nginx; it only exposes `:8082`. Example:

```nginx
server {
  listen 80;
  server_name checkportal.example.local;
  location / {
    proxy_pass http://127.0.0.1:8082;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

For full Mic/HID/USB support, terminate TLS in the outer Nginx (HTTPS + trusted cert) — browser APIs require a secure context.

---

## 9. Troubleshooting

- `503 DB_UNAVAILABLE` — SQLite cannot be opened. Check `./data` permissions (`chown node:node` in Docker) and `DB_PATH` volume `./data:/app/data`. On Vercel this is expected — demo fallback handles it; set `DEMO_MODE=true` to silence the warning.
- `401 INVALID_CREDENTIALS` — wrong user/password. The initial admin is created from `ADMIN_USERNAME`/`ADMIN_PASSWORD` on first boot when `users` is empty.
- Snipe-IT `401/404/422/504` — token, accessory ID or network. Diagnostics keep working; only `POST /api/baja` fails (or is mocked in demo).

---

## 10. Contributing, Project Status & License

> **Project status — v1.0.0:** This release is the first functional version (`v1.0.0`) — a stable, evolutive base ready for production use and open to future improvements. The current Snipe-IT wiring is intentionally basic/optional (see §2); each deployment can expand the mapping (`ACCESSORY_*_ID`, `SNIPE_BAJAS_USER_ID`, checkout notes) without touching the core diagnostics.

PRs welcome. Keep `tsc --noEmit` clean and files ≤150 lines.

**MIT** — see [LICENSE](LICENSE). This is a community, generic edition of the original internal tool, rebranded as *CheckPortal — IT Peripheral Diagnostic Suite*.

---

*Built for IT teams that need proof, not guesswork.*
