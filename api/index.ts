/**
 * Vercel serverless entry for CheckPortal API.
 * Re-exports the Express app from server/index.ts.
 * All /api/* requests are routed here via vercel.json rewrites.
 * In demo mode (Vercel env), SQLite falls back to in-memory store.
 */
import app from '../server/index.js';

export default app;
