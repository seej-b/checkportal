import { Router, type Request, type Response } from 'express';
import {
  SNIPE_BAJAS_USER_ID,
  accessoryMap,
  isBrandKey,
  isDemoMode,
  snipeConfigured,
} from '../config.js';
import { checkoutAccessory } from '../services/snipeit.service.js';

export const bajaRouter = Router();

interface BajaBody {
  brandKey?: unknown;
  diagnosticLogs?: unknown;
}

/**
 * Dar de baja por fallo.
 * Body: { brandKey: "logitech"|"jabra"|"plantronics"|"genericas", diagnosticLogs?: string }
 * En modo demo (Vercel sin Snipe-IT), simula la baja sin llamar a Snipe-IT para evitar 500.
 */
bajaRouter.post('/baja', async (req: Request, res: Response): Promise<void> => {
  const body = req.body as BajaBody;
  const { brandKey, diagnosticLogs = '' } = body;

  if (!isBrandKey(brandKey)) {
    res.status(400).json({
      ok: false,
      message: 'brandKey inválido. Valores permitidos: logitech, jabra, plantronics, genericas.',
    });
    return;
  }

  const accessoryId = accessoryMap()[brandKey];
  if (!accessoryId) {
    if (isDemoMode()) {
      res.json({
        ok: true,
        message: `[Demo] Baja simulada: ${brandKey} (sin accesorio configurado) registrada correctamente.`,
        demo: true,
      });
      return;
    }
    res.status(500).json({
      ok: false,
      message: `No hay ID de accesorio configurado para "${brandKey}". Revisa el .env (ACCESSORY_*_ID).`,
    });
    return;
  }

  if (!snipeConfigured()) {
    if (isDemoMode()) {
      res.json({
        ok: true,
        message: `[Demo] Baja simulada: ${brandKey} (accesorio ${accessoryId}) registrada correctamente. Snipe-IT no configurado, simulacion local.`,
        demo: true,
        brandKey,
        accessoryId,
      });
      return;
    }
    res.status(500).json({
      ok: false,
      message: 'Snipe-IT no configurado en el servidor. Revisa SNIPE_BASE_URL, SNIPE_API_TOKEN y SNIPE_BAJAS_USER_ID.',
    });
    return;
  }

  const logsSnippet = String(diagnosticLogs ?? '').slice(0, 2000);
  const note = `CheckPortal: Baja por fallo [${brandKey}] - Logs: ${logsSnippet || '(sin logs)'}`;

  try {
    const result = await checkoutAccessory({
      accessoryId,
      assignedToUserId: Number(SNIPE_BAJAS_USER_ID),
      note,
    });

    if (!result.ok) {
      if (isDemoMode()) {
        // En demo, incluso si Snipe falla, simula exito para no romper la UX
        res.json({
          ok: true,
          message: `[Demo] Baja simulada tras fallo Snipe-IT: ${brandKey} (accesorio ${accessoryId}). Mensaje original: ${result.message}`,
          demo: true,
          details: result.details,
        });
        return;
      }
      res.status(502).json({ ok: false, message: result.message, details: result.details });
      return;
    }
    res.json({
      ok: true,
      message: `Baja registrada: ${brandKey} (accesorio ${accessoryId}) asignada a usuario ${SNIPE_BAJAS_USER_ID}.`,
      data: result.data,
    });
  } catch (err: unknown) {
    if (isDemoMode()) {
      res.json({
        ok: true,
        message: `[Demo] Baja simulada: ${brandKey} registrada correctamente (simulacion local, Snipe-IT no disponible).`,
        demo: true,
      });
      return;
    }
    res.status(504).json({
      ok: false,
      message: err instanceof Error ? err.message : 'Error desconocido contactando Snipe-IT.',
    });
  }
});
