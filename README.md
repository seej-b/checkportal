**Idioma / Language:** [🇪🇸 Español](README.md) | [🇺🇸 English](README.en.md)

# CheckPortal — IT Peripheral Diagnostic Suite

> Plataforma web centralizada para diagnosticar diademas, teclados y ratones en un único entorno controlado.  
> Flujo profesional, auditable y con marca de tiempo para equipos de IT.

Demo en vivo: **https://checkportal-beryl.vercel.app**

![CheckPortal Dashboard](docs/screenshots/dashboard.png)

[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20Vite%205%20%7C%20Express%204%20%7C%20SQLite-blue?style=flat-square)]() [![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)]() [![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()

---

## Funcionalidades principales

- **Diademas / Audio:** prueba de micrófono con vúmetro 0–100% y validación MUTE, test de altavoces L/R y barrido, monitor de estabilidad de cable.
- **Teclado:** matriz virtual completa, métricas de rollover y cobertura, detección de teclas pegadas y test de cable.
- **Ratón:** pads por botón, doble clic y arrastre, tracking en canvas, rueda y calidad de scroll.
- **Consola de logs:** registro centralizado con niveles, exportación y tabla de veredicto objetiva.
- **Modo demo:** sin base de datos funciona al 100% en Vercel (almacén en memoria).

> **Estado del proyecto — v1.0.0:** Esta es la primera versión funcional (`v1.0.0`), base estable y evolutiva abierta a futuras mejoras. La integración con **Snipe-IT es completamente opcional** — depende de cada entorno — y hoy opera como conexión inicial/básica (`POST /api/baja`) ampliable según necesidad.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| SPA | React 18 + Vite 5 + React Router 6 + TypeScript |
| Estilos | Tailwind CSS v3, lucide-react |
| Backend | Node.js 20 + Express 4 + Helmet/CORS/Morgan |
| Datos | SQLite (`better-sqlite3`) + JWT + fallback en memoria |
| Deploy | Docker multi-stage, Vercel (`vercel.json` + `api/index.ts`) |

```
Browser (Chrome/Edge, HTTPS o localhost)
  → http://localhost:8082
  → Express (dist/ SPA + /api/*)
  → Snipe-IT API v1 (solo si está configurado)
```

---

## Inicio rápido

### Local
```bash
cp .env.example .env   # define JWT_SECRET y ADMIN_*
npm install
npm run dev        # http://localhost:5178
# terminal 2: npm run server:dev  # http://localhost:5055
```
Login demo: `admin / CheckPortal2026!`

### Docker
```bash
cp .env.example .env
docker compose up -d --build
# http://localhost:8082  —  /api/health
```

Guía completa, API y despliegue avanzado → **[Guía Técnica, API y Despliegue Avanzado](docs/TECHNICAL_GUIDE.md)**

---

## Capturas

![Diademas](docs/screenshots/headset.png)

![Teclado](docs/screenshots/keyboard.png)

![Ratón](docs/screenshots/mouse.png)

---

## Licencia

MIT — ver [LICENSE](LICENSE). © 2026 Keduin Sebastián Jiménez Bravo. CheckPortal — IT Peripheral Diagnostic Suite.
