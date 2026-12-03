# CheckPortal — Technical Guide / Guía Técnica

> Deep reference for environment, API, Nginx and troubleshooting.  
> Referencia profunda de entorno, API, Nginx y diagnóstico de errores.

This document contains the extensive sections moved from the main README to keep the front page concise.  
Este documento contiene las secciones extensas movidas del README para mantener la portada concisa.

---

## 1. Environment Variables / Variables de Entorno

Copy `.env.example` → `.env`. All `VITE_*` are public (bundled in JS), `SNIPE_*` / `JWT_SECRET` stay backend-only.  
Copia `.env.example` → `.env`. Todo `VITE_*` es público, `SNIPE_*` / `JWT_SECRET` permanece solo en backend.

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

| Variable | Scope | Description |
|---|---|---|
| `PORT` / `HOST_PORT` | server / docker | Internal `5055` / external `8082` (`${HOST_PORT}:${PORT}`) |
| `VITE_API_BASE` | public | Empty = same origin `/api` |
| `VITE_DEMO_MODE` | public | `true` enables `localStorage` fallback + demo badge on `/login` |
| `JWT_SECRET` | server only | ≥32 chars, required for prod |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | server | Seed admin when `users` empty |
| `DB_PATH` | server | `/app/data/checkportal.db` in Docker, `./data/checkportal.db` locally |
| `DEMO_MODE` | server | `true` → in-memory store + mocked Snipe-IT (Vercel) |
| `SNIPE_BASE_URL` / `SNIPE_API_TOKEN` / `SNIPE_BAJAS_USER_ID` | server | Snipe-IT v1 API, token, disposal user |
| `ACCESSORY_*_ID` | server | Brand → accessory ID mapping |

`DEMO_MODE=true` disables SQLite/Snipe-IT and keeps diagnostics 100% functional. Keep `false` for Docker/local.

---

## 2. API Reference / Referencia de la API

All `/api/*` respond `JSON { ok, error, code }` with `Cache-Control: no-store`.  
Todas las respuestas `/api/*` son `JSON { ok, error, code }` con `no-store`.

| Method | Path | Auth | Description / Descripción |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ status, uptime, demo }` |
| `GET` | `/api/config` | — | `{ brands: [{ key, accessoryId }] }` (no secrets) |
| `POST` | `/api/auth/login` | — | `{ username, password }` → `cp_session` cookie (JWT 8h) |
| `GET` | `/api/auth/me` | cookie/Bearer | Current user / Usuario actual |
| `POST` | `/api/auth/logout` | cookie | Clears cookie / Limpia cookie |
| `GET` | `/api/users` | JWT | List users / Listar usuarios |
| `POST` | `/api/users` | JWT | Create user / Crear usuario |
| `DELETE` | `/api/users/:id` | JWT | Delete user (blocks self) / Eliminar (bloquea propio) |
| `PATCH` | `/api/users/:id/password` | JWT | Reset password / Restablecer contraseña |
| `POST` | `/api/baja` | JWT | Checkout accessory as failed (or `[Demo]` mocked) / Baja como fallado (o simulado) |

---

## 3. Nginx Reference / Referencia Nginx

`nginx/default.conf` is reference only — CheckPortal only exposes `:8082`.  
`nginx/default.conf` es solo referencia — CheckPortal solo expone `:8082`.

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

For full Mic/HID/USB, terminate TLS in the outer Nginx (HTTPS + trusted cert) — browser APIs require secure context.  
Para Mic/HID/USB completo, termina TLS en el Nginx externo (HTTPS) — las APIs requieren contexto seguro.

---

## 4. Troubleshooting / Solución de problemas

- `503 DB_UNAVAILABLE` — SQLite cannot be opened. Check `./data` perms (`chown node:node`) and `DB_PATH` volume `./data:/app/data`. On Vercel this is expected — demo fallback handles it; set `DEMO_MODE=true` to silence. / Revisa permisos de `./data` y volumen `DB_PATH`; en Vercel es esperado.
- `401 INVALID_CREDENTIALS` — Wrong user/password. Initial admin from `ADMIN_USERNAME`/`ADMIN_PASSWORD` on first boot. / Usuario/contraseña incorrectos; admin inicial desde `.env` al primer arranque.
- Snipe-IT `401/404/422/504` — Token, accessory ID or network. Diagnostics keep working; only `POST /api/baja` fails (or mocked in demo). / Token, ID o red; solo falla la baja (simulada en demo).

---

See `README.md` (ES) and `README.en.md` (EN) for the executive summary and `v1.0.0` scope note.  
Ver `README.md` (ES) y `README.en.md` (EN) para el resumen ejecutivo y nota de alcance `v1.0.0`.
