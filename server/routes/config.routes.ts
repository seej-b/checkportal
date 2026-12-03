import { Router, type Request, type Response } from 'express';
import { ALLOWED_BRANDS, accessoryMap } from '../config.js';

export const configRouter = Router();

/**
 * Mapa marca → accessoryId.
 * Nunca expone SNIPE_BASE_URL ni SNIPE_API_TOKEN.
 */
configRouter.get('/config', (_req: Request, res: Response): void => {
  const ids = accessoryMap();
  const brands = ALLOWED_BRANDS.map((key) => ({
    key,
    accessoryId: ids[key] === '' ? null : Number(ids[key]),
  }));
  res.json({ ok: true, brands });
});
