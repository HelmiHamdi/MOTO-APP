import express from 'express';
import cors from 'cors';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { api } from '../routers/index.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { tick } from '../controllers/dispatch.service.js';
import { initSocket } from './socket.js';

// App Express seule (sans socket ni timer) : utilisée par Vercel (api/index.ts)
export function createApp() {
  const app = express();
  // Derrière un proxy (hébergeur) : sans cela, la limite de tentatives est partagée par tous les utilisateurs
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json({ limit: '20kb' }));
  app.get('/', (_req, res) => void res.json({ ok: true, name: 'moto-tn-server' }));
  app.use('/api', api);
  app.use('/admin', express.static(fileURLToPath(new URL('../public/admin', import.meta.url))));
  app.use(errorHandler);
  return app;
}

export function createServer() {
  const app = createApp();
  const server = http.createServer(app);
  const io = initSocket(server);
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await tick(); } catch (e) { console.error(e); } finally { busy = false; }
  }, 2000);
  const stop = () => { clearInterval(timer); return new Promise((r) => io.close(r)); };
  return { server, stop };
}