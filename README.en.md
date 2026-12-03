**Idioma / Language:** [🇪🇸 Español](README.md) | [🇺🇸 English](README.en.md)

# CheckPortal — IT Peripheral Diagnostic Suite

> Centralized web platform to diagnose headsets, keyboards and mice in a single controlled environment.  
> Professional, auditable, time-stamped workflow for IT teams.

Live demo: **https://checkportal-beryl.vercel.app**

![CheckPortal Dashboard](docs/screenshots/dashboard.png)

[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20Vite%205%20%7C%20Express%204%20%7C%20SQLite-blue?style=flat-square)]() [![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)]() [![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()

---

## Key Features

- **Headsets / Audio:** microphone vu-meter 0–100% with MUTE validation, L/R speaker and sweep test, cable stability.
- **Keyboard:** full virtual matrix, rollover and coverage metrics, stuck-key detection and cable test.
- **Mouse:** per-button pads, double-click and drag, canvas tracking, wheel and scroll quality.
- **Log console:** centralized levels, export and objective verdict table.
- **Demo mode:** 100% functional on Vercel without a database (in-memory store).

> **Project scope — v1.0.0:** This is the first functional version (`v1.0.0`), a stable evolutive base open to future improvements. **Snipe-IT integration is fully optional** — it depends on each environment — and today works as an initial/basic connection (`POST /api/baja`) that can be extended as needed.

---

## Tech stack

| Layer | Technology |
|---|---|
| SPA | React 18 + Vite 5 + React Router 6 + TypeScript |
| Styles | Tailwind CSS v3, lucide-react |
| Backend | Node.js 20 + Express 4 + Helmet/CORS/Morgan |
| Data | SQLite (`better-sqlite3`) + JWT + in-memory fallback |
| Deploy | Docker multi-stage, Vercel (`vercel.json` + `api/index.ts`) |

```
Browser (Chrome/Edge, HTTPS or localhost)
  → http://localhost:8082
  → Express (dist/ SPA + /api/*)
  → Snipe-IT API v1 (only if configured)
```

---

## Quick start

### Local
```bash
cp .env.example .env   # set JWT_SECRET and ADMIN_*
npm install
npm run dev        # http://localhost:5178
# terminal 2: npm run server:dev  # http://localhost:5055
```
Demo login: `admin / CheckPortal2026!`

### Docker
```bash
cp .env.example .env
docker compose up -d --build
# http://localhost:8082  —  /api/health
```

Full guide, API and advanced deploy → **[Technical Guide, API and Advanced Deploy](docs/TECHNICAL_GUIDE.md)**

---

## Screenshots

![Headset](docs/screenshots/headset.png)

![Keyboard](docs/screenshots/keyboard.png)

![Mouse](docs/screenshots/mouse.png)

---

## License

MIT — see [LICENSE](LICENSE). © 2026 Keduin Sebastián Jiménez Bravo. CheckPortal — IT Peripheral Diagnostic Suite.
