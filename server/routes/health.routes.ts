import { Router, type Request, type Response } from 'express';
import { isDemoMode } from '../config.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response): void => {
  res.json({ status: 'ok', uptime: process.uptime(), demo: isDemoMode() });
});

healthRouter.get('/health/demo', (_req: Request, res: Response): void => {
  res.json({ demo: isDemoMode(), message: isDemoMode() ? 'Demo mode activo: diagnosticos 100% funcionales sin BD.' : 'Modo produccion: SQLite/Snipe-IT requeridos.' });
});
