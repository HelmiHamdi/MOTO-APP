import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../config/app.js';
import { connectDBServerless } from '../config/db.js';
import { env } from '../config/env.js';
import { tick } from '../controllers/dispatch.service.js';

const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (env.jwtSecret.length < 32 || !env.clerkSecretKey) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      return void res.end(JSON.stringify({ error: 'Variables JWT_SECRET / CLERK_SECRET_KEY manquantes sur Vercel' }));
    }
    await connectDBServerless();

    // Remplace le setInterval(tick) : à appeler chaque minute par un cron externe
    if (req.url?.startsWith('/cron/tick')) {
      const secret = process.env.CRON_SECRET;
      if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
        res.statusCode = 401;
        return void res.end('unauthorized');
      }
      await tick();
      res.setHeader('content-type', 'application/json');
      return void res.end(JSON.stringify({ ok: true }));
    }

    return (app as any)(req, res);
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: 'Erreur serveur' }));
  }
}