import { DbUnavailableError, getDb } from './database.js';
import { migrate } from './migrations.js';
import { isDemoMode } from '../config.js';
import { memInit } from './memoryStore.js';

/** Arranque de BD: abre (creando carpeta) y aplica migraciones pendientes. En modo demo usa memoria. */
export function initDb(): void {
  if (isDemoMode()) {
    try {
      memInit();
    } catch (err) {
      throw new DbUnavailableError('No se pudo inicializar el almacen en memoria.', { cause: err });
    }
    return;
  }
  try {
    migrate(getDb());
  } catch (err) {
    if (err instanceof DbUnavailableError) {
      // Fallback automatico a memoria si SQLite no esta disponible (Vercel / FS solo lectura)
      // eslint-disable-next-line no-console
      console.warn('[CheckPortal] SQLite no disponible, usando almacenamiento en memoria (demo fallback).', err);
      try {
        memInit();
        return;
      } catch (memErr) {
        throw new DbUnavailableError('No se pudo inicializar el almacen en memoria.', { cause: memErr });
      }
    }
    throw new DbUnavailableError('No se pudo inicializar la base de datos.', { cause: err });
  }
}
