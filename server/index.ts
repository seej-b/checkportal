/**
 * CheckPortal — Servidor Express (SPA + proxy seguro Snipe-IT).
 * Sirve dist/ y expone /api/* sin filtrar jamás token ni URL base.
 */
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { PORT, authConfigured, isDemoMode, snipeConfigured } from './config.js';
import { initDb } from './db/initDb.js';
import { sendError } from './lib/httpError.js';
import { noCache } from './middleware/noCache.js';
import { requireAuth } from './middleware/requireAuth.js';
import { authRouter } from './routes/auth.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { configRouter } from './routes/config.routes.js';
import { bajaRouter } from './routes/baja.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// dist-server/ -> ../dist (SPA compilada por Vite)
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

export const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

try {
  initDb();
  if (isDemoMode()) {
    // eslint-disable-next-line no-console
    console.log('[CheckPortal] Modo demo activo: almacenamiento en memoria. Los diagnosticos funcionan sin BD.');
  }
} catch (err) {
  // eslint-disable-next-line no-console
  console.error('[CheckPortal] Error inicializando SQLite:', err);
  if (isDemoMode()) {
    // eslint-disable-next-line no-console
    console.warn('[CheckPortal] Continuando en modo demo pese al error de BD.');
  }
}

app.use('/api', noCache);
app.use('/api', healthRouter);
app.use('/api', configRouter);
app.use('/api', authRouter);
app.use('/api', requireAuth, usersRouter);
app.use('/api', requireAuth, bajaRouter);

app.use('/api', (_req: Request, res: Response): void => {
  res.status(404).json({ ok: false, error: 'Ruta API no encontrada.', code: 'NOT_FOUND' });
});

// Estaticos SPA (solo si existe dist/, ej. en prod/Docker o Vercel)
app.use(express.static(DIST_DIR));

// Fallback SPA para react-router (no intercepta /api)
app.get('*', noCache, (req: Request, res: Response, next): void => {
  if (req.path.startsWith('/api')) {
    next();
    return;
  }
  res.sendFile(path.join(DIST_DIR, 'index.html'), (err) => {
    if (err) next();
  });
});

// Captura global: cualquier excepcion no controlada responde JSON, nunca HTML.
app.use((err: unknown, req: Request, res: Response, _next: NextFunction): void => {
  // eslint-disable-next-line no-console
  console.error('[CheckPortal] Error no controlado:', err);
  if (res.headersSent) return;
  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  sendError(res, err);
});

const shouldListen = process.env.NODE_ENV !== 'test' && !process.env.VERCEL;

if (shouldListen) {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`CheckPortal escuchando en http://localhost:${PORT}`);
    if (isDemoMode()) {
      // eslint-disable-next-line no-console
      console.log('[CheckPortal] Demo mode: diagnosticos 100% funcionales sin Snipe-IT ni SQLite.');
    }
    if (!authConfigured()) {
      // eslint-disable-next-line no-console
      console.warn('[CheckPortal] Aviso: JWT_SECRET por defecto. Define JWT_SECRET (>=32 chars) en .env para produccion.');
    }
    if (!snipeConfigured() && !isDemoMode()) {
      // eslint-disable-next-line no-console
      console.warn('[CheckPortal] Aviso: Snipe-IT incompleto. Copia .env.example a .env y completa los valores.');
    }
  });
}

export default app;
