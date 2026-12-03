**Idioma / Language:** [🇪🇸 Español](README.md) | [🇺🇸 English](README.en.md)

# CheckPortal — IT Peripheral Diagnostic Suite

> **Plataforma web centralizada para diagnosticar diademas, teclados y ratones en un único entorno controlado.**  
> Reemplaza páginas genéricas y ajustes manuales de Windows con un flujo profesional, auditable y con marca de tiempo.

[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20Vite%205%20%7C%20Express%204%20%7C%20SQLite-blue?style=flat-square)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()
[![Demo](https://img.shields.io/badge/Demo-Vercel-black?style=flat-square)](https://checkportal.vercel.app)

---

## 1. Descripción del problema

Los equipos de IT pierden horas depurando fallos del inventario de periféricos — falsos contactos de diadema, teclas pegadas, ghosting, doble clic por fallo de micro-switch y drivers USB inestables — repartidos en múltiples sitios genéricos y diálogos de Windows. Los fallos son físicos (micro-desconexiones de cable), lógicos (rollover, teclas pegadas) y de conectividad (drivers genéricos vs. propietarios).

**CheckPortal lo resuelve:**

- Detectando el hardware conectado con APIs nativas del navegador (`MediaDevices`, `WebHID`, `WebUSB`) y exponiendo el `VID:PID`.
- Ejecutando pruebas reproducibles de audio, teclado y ratón con retroalimentación visual inmediata (Verde = APTO, Rojo = FALLO, Ámbar = ADVERTENCIA).
- Registrando evidencia en un log centralizado y exportable con marca de tiempo.
- Registrando opcionalmente la baja en **Snipe-IT** vía proxy seguro en el backend (el token nunca sale del servidor).

Principio de diseño: **System / IT Dashboard en Dark Mode**, colores de veredicto estrictos, componentes accesibles y logs listos para auditoría.

---

## 2. Funcionalidades

### Core y Detección de Dispositivos

- `MediaDevices.enumerateDevices()` + monitoreo en vivo de `devicechange` para falsos contactos.
- WebHID / WebUSB (donde el navegador lo permite): nombre del dispositivo, fabricante y `VID:PID` para detectar drivers genéricos.
- `LogConsole` — consola con marca de tiempo (`[10:15:33] [usb] Falso contacto detectado`), niveles `info / success / warn / error`, pausar/copiar/limpiar, buffer circular de 500 líneas y exportación a `.txt`.
- Ciclo de sesión hot-plug (`useDeviceSession`): `devicechange` + `connect`/`disconnect`; desconexión en mitad de la prueba muestra banner; un nuevo dispositivo incrementa `generation` y aísla el estado.

### Diademas / Audio — `/diademas`

- **Micrófono:** VuMeter en tiempo real 0–100% (RMS + `AnalyserNode` + `requestAnimationFrame`). **Prueba MUTE** exige <2% durante 1 s con el botón físico de mute — APTO/FALLO.
- **Altavoces:** `ToneGenerator` 440 Hz — Izquierdo (`-1`), Derecho (`+1`), barrido I→D vía `StereoPannerNode` con fallback mono.
- **Cable:** `CableStabilityMonitor` 15 s + monitoreo global.
- **Veredicto:** micro + MUTE + I/D + cable → **APTO / CON OBSERVACIONES / RECHAZADO**.
- **Baja:** selector de marca + confirmación en 2 pasos + `POST /api/baja` con logs de sesión.

### Teclado — `/teclados`

- **Matriz virtual** (~100 teclas, distribución ES): Gris pendiente · Azul pulsada · Verde probada OK · Rojo pegada.
- **Rollover:** N-Key actual/máximo en vivo + cobertura probadas/pendientes.
- **Detección de pegadas:** sin `keyup` durante 5 s o `e.repeat` x30 → alerta + log `error`.
- **Teclas protegidas** `F1–F12`, `Tab`/`Space`/`Meta`/`Alt`/`Menu`/`Escape` capturadas en fase `capture` con `preventDefault()` (fuera de `textarea`/`input`) — evita recarga de ayuda o menú Inicio.
- **Cable:** `devicechange` HID/USB + monitor 15 s + área de escritura libre.
- **Veredicto:** % de cobertura, máximo N-Key, número de pegadas.

### Ratón — `/ratones`

- **Pads de clic:** validación estricta por botón `e.button` (Izq.=0, Medio=1, Der.=2, M4=3, M5=4); botón equivocado muestra ADVERTENCIA sin marcar.
- **Doble clic:** intervalo exacto en ms, FALLO si <50 ms + historial y contador de fallos.
- **Arrastrar y mantener:** arrastrar bloque A→B sin soltar; soltar antes = FALLO (micro-switch).
- **Tracking:** canvas de dibujo libre, salto >60 px, distancia y limpieza rápida.
- **Rueda:** zona ampliada con scroll de página bloqueado, flechas ARRIBA/ABAJO + barra de velocidad.
- **Calidad de scroll:** simulador de chat + estabilidad `(1 − invertidos/total) × 100` con antirrebote (2+ pulsos opuestos consecutivos, muestra >20 para FALLO); >95% Fluido APTO, 85–95% Saltos ADVERTENCIA, <85% Encoder FALLO.
- **Arrastrar selección de texto:** 3 párrafos reales; soltar con botón presionado = FALLO.
- **Veredicto:** tabla de métricas + cascada estricta (cualquier FALLO → RECHAZADO).

### Autenticación, Usuarios y Snipe-IT

- **Autenticación:** SQLite `better-sqlite3` WAL (`DB_PATH` `/app/data/checkportal.db` en Docker, `./data/checkportal.db` en local) + JWT 8 h en cookie httpOnly `cp_session`. `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` + cabeceras `no-store`. Frontend `/login` (Dark) + `ProtectedRoute`.
- **Usuarios:** `GET /api/users`, `POST /api/users`, `DELETE /api/users/:id` (403 `SELF_DELETE`), `PATCH /api/users/:id/password`. UI en `/usuarios` (tabla, modal de creación, botón `Key` para restablecer con ojo).
- **Proxy Snipe-IT:** el token vive solo en `server/` (nunca `VITE_*`). `GET /api/health`, `GET /api/config` (marcas sin secretos), `POST /api/baja {brandKey, diagnosticLogs?}` → `POST {SNIPE_BASE_URL}/accessories/{id}/checkout` con `AbortController` 12 s, mapeo 401/404/422/504.

### Modo Demo (Vercel)

Cuando `DEMO_MODE=true` o al correr en Vercel (`VERCEL=1`) sin una BD escribible, el servidor cambia a **almacenamiento en memoria** y **simula el checkout de Snipe-IT** para que todas las pruebas funcionen al 100% sin errores `500`. Docker/SQLite permanece intacto cuando `DEMO_MODE=false`.

El frontend además hace fallback a login simulado en `localStorage` (`admin / CheckPortal2026!`) si la API no está disponible — ideal para un despliegue solo-estático.

> **Estado del proyecto — v1.0.0 y alcance Snipe-IT:** Esta es una primera versión funcional (`v1.0.0`), pensada como base evolutiva abierta a futuras mejoras e integraciones. La **integración con Snipe-IT es completamente opcional** — depende de si la organización o usuario utiliza ese sistema de inventario — y actualmente funciona como una conexión inicial/básica (`POST /api/baja` checkout) que puede ampliarse según las necesidades de cada entorno.

---

## 3. Stack Tecnológico y Arquitectura

```
Navegador (Chrome/Edge, contexto seguro: localhost o HTTPS)
  → http://localhost:8082 (o https://tu-dominio.example.local)
  → Express (sirve dist/ SPA + /api/*)
  → Snipe-IT API v1 (solo backend)
```

| Capa | Tecnología |
|---|---|
| SPA | React 18 + TypeScript estricto + Vite 5 + React Router 6 |
| Estilos | Tailwind CSS v3 (`darkMode: class`), tokens semánticos `verdict`, `lucide-react` |
| Backend | Node.js 20 + Express 4 + Helmet + CORS + Morgan + dotenv |
| Auth y Almacén | `better-sqlite3` + `bcryptjs` + `jsonwebtoken` (+ fallback en memoria para demo) |
| Despliegue | Dockerfile multi-stage, `docker-compose.yml`, `vercel.json` + `api/index.ts` |

```
checkportal/
├── src/
│   ├── app/ (router, layout/AppShell/Sidebar/Topbar, providers/Log + Auth)
│   ├── shared/ (components/Button/Badge/TestCard/LogConsole, hooks, lib, types)
│   ├── features/ (core-devices, headset, keyboard, mouse, dashboard, admin, auth)
│   └── styles/
├── server/ (index, config, routes/*, services/snipeit, db/*, middleware)
├── api/ (index.ts — entrada serverless de Vercel re-exportando la app Express)
├── public/ (iconos, manifest)
├── nginx/default.conf (ejemplo de reverse-proxy de referencia)
├── Dockerfile, docker-compose.yml, vercel.json
└── dist/ (Vite) + dist-server/ (tsc) — generados en build
```

Convenciones clean-code: archivos ≤150 líneas, SRP, hooks `useXTest` sin JSX, evaluadores puros (`*Evaluator.ts`), `Verdict = pass | fail | warn | idle | testing`.

---

## 4. Inicio Rápido

### Requisitos

- Node.js ≥20, npm
- Chrome/Edge actualizado (WebHID/WebUSB/Mic requieren contexto seguro: `localhost` o HTTPS)

### Local (Vite + Express)

```bash
cp .env.example .env
# Edita .env: define JWT_SECRET (>=32 chars), SNIPE_* si usas Snipe-IT, ADMIN_*

npm install

# Terminal 1 — Vite dev (http://localhost:5178, proxy /api → :5055)
npm run dev

# Terminal 2 — Express con recarga (http://localhost:5055)
npm run server:dev
```

Abre http://localhost:5178 e inicia sesión con `admin / CheckPortal2026!` (o tus valores de `.env`).

Scripts:

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor dev de Vite |
| `npm run server:dev` | `tsx --watch server/index.ts` |
| `npm run typecheck` / `typecheck:server` | `tsc --noEmit` cliente / servidor |
| `npm run build` | `vite build` → `dist/` + `tsc -p tsconfig.server.json` → `dist-server/` |
| `npm start` | `node dist-server/index.js` (sirve SPA + API) |

### Docker

La app escucha en `PORT=5055` **dentro** del contenedor; compose publica `8082`:

```yaml
ports:
  - "${HOST_PORT:-8082}:${PORT:-5055}"
```

```bash
cp .env.example .env
docker compose build --pull
docker compose up -d --remove-orphans
docker compose logs --tail=100 checkportal
# → http://localhost:8082 — salud: http://localhost:8082/api/health
```

El script auxiliar hace `git pull` + rebuild:

```bash
chmod +x update.sh
./update.sh
```

### Vercel (Demo en Vivo)

1. Importa el repo en [vercel.com](https://vercel.com/new).
2. Vercel detecta automáticamente `framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`.
3. `vercel.json` redirige `/api/*` a la función serverless `api/index.ts` y el resto a `index.html`.
4. En Vercel, `VERCEL=1` activa el **modo demo** automáticamente — sin BD/Snipe-IT, los diagnósticos funcionan 100% en el cliente.
5. Define `VITE_DEMO_MODE=true` (Build Env) para activar el fallback `localStorage` del frontend y mostrar las credenciales demo en `/login`.
6. Variables opcionales en el dashboard de Vercel: `JWT_SECRET`, `SNIPE_BASE_URL`, `SNIPE_API_TOKEN`, etc. — el modo demo persiste si las dejas vacías.

Vista previa local de Vercel:

```bash
npm i -g vercel
vercel dev
```

---

## 5. Variables de Entorno

Copia `.env.example` → `.env`. Variables clave:

```env
PORT=5055
HOST_PORT=8082
NODE_ENV=production

VITE_API_BASE=
VITE_APP_NAME=CheckPortal
VITE_DEMO_MODE=false

JWT_SECRET=cambia-este-secreto-por-uno-de-al-menos-32-caracteres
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

- `VITE_*` = público (empaquetado en el JS). Todo `SNIPE_*` / `JWT_SECRET` permanece solo en el backend.
- `DEMO_MODE=true` → almacén en memoria + Snipe-IT simulado; SQLite se ignora. Mantén `false` para Docker/local.

---

## 6. Referencia de la API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ status, uptime, demo }` |
| `GET` | `/api/config` | — | `{ brands: [{ key, accessoryId }] }` (sin secretos) |
| `POST` | `/api/auth/login` | — | `{ username, password }` → cookie `cp_session` (JWT 8 h) |
| `GET` | `/api/auth/me` | cookie/Bearer | Usuario actual |
| `POST` | `/api/auth/logout` | cookie | Limpia la cookie |
| `GET` | `/api/users` | JWT | Listar usuarios |
| `POST` | `/api/users` | JWT | Crear usuario |
| `DELETE` | `/api/users/:id` | JWT | Eliminar usuario (bloquea auto-eliminación) |
| `PATCH` | `/api/users/:id/password` | JWT | Restablecer contraseña |
| `POST` | `/api/baja` | JWT | Checkout de accesorio como fallado (o `[Demo]` simulado) |

Todas las respuestas `/api/*` son JSON `{ ok, error, code }` con `Cache-Control: no-store` y nunca HTML en errores.

---

## 7. Capturas de pantalla

> Placeholder — reemplaza con tus propias capturas (`docs/screenshots/`).

| Captura | Ruta |
|---|---|
| Dashboard (4 pilares + monitor de cable) | `docs/screenshots/dashboard.png` |
| Diademas — VuMeter y ToneGenerator | `docs/screenshots/headset.png` |
| Teclado — Matriz y Rollover | `docs/screenshots/keyboard.png` |
| Ratón — ClickPads, DragHold, Tracking, Wheel | `docs/screenshots/mouse.png` |
| LogConsole y DiagnosticSummary | `docs/screenshots/log.png` |
| Login y administración de usuarios | `docs/screenshots/auth.png` |

```md
## Capturas de pantalla
![Dashboard](docs/screenshots/dashboard.png)
![Diademas](docs/screenshots/headset.png)
![Teclado](docs/screenshots/keyboard.png)
![Ratón](docs/screenshots/mouse.png)
```

---

## 8. Referencia Nginx

`nginx/default.conf` es solo **de referencia**. CheckPortal no configura el Nginx global; solo expone `:8082`. Ejemplo:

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

Para soporte completo de Mic/HID/USB, termina TLS en el Nginx externo (HTTPS + cert de confianza) — las APIs del navegador requieren contexto seguro.

---

## 9. Solución de problemas

- `503 DB_UNAVAILABLE` — SQLite no se pudo abrir. Revisa permisos de `./data` (`chown node:node` en Docker) y volumen `DB_PATH` `./data:/app/data`. En Vercel es esperado — el fallback demo lo maneja; define `DEMO_MODE=true` para silenciar el aviso.
- `401 INVALID_CREDENTIALS` — usuario/contraseña incorrectos. El admin inicial se crea desde `ADMIN_USERNAME`/`ADMIN_PASSWORD` en el primer arranque cuando `users` está vacía.
- Snipe-IT `401/404/422/504` — token, ID de accesorio o red. Los diagnósticos siguen funcionando; solo falla `POST /api/baja` (o se simula en demo).

---

## 10. Contribuir, Estado del Proyecto y Licencia

> **Estado del proyecto — v1.0.0:** Esta entrega es la primera versión funcional (`v1.0.0`) — una base estable y evolutiva lista para uso productivo y abierta a futuras mejoras. El cableado actual con Snipe-IT es intencionalmente básico/opcional (ver §2); cada despliegue puede ampliar el mapeo (`ACCESSORY_*_ID`, `SNIPE_BAJAS_USER_ID`, notas de checkout) sin tocar el núcleo de diagnóstico.

PRs bienvenidos. Mantén `tsc --noEmit` limpio y archivos ≤150 líneas.

**MIT** — ver [LICENSE](LICENSE). Esta es una edición comunitaria y genérica de la herramienta interna original, rebautizada como *CheckPortal — IT Peripheral Diagnostic Suite*.

---

*Construido para equipos de IT que necesitan pruebas, no conjeturas.*
