import type { Request, Response } from 'express';
import { reverseGeocode, inTunisia } from '../utils/geo.js';
import { fail } from '../utils/errors.js';

export async function reverse(req: Request, res: Response) {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  if (!inTunisia({ lat, lng })) throw fail(400, 'Position hors de Tunisie');
  res.json({ address: await reverseGeocode({ lat, lng }) });
}