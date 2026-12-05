import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Ride, DONE } from '../models/Ride.js';
import { idOf } from '../utils/validators.js';
import { fail } from '../utils/errors.js';
import * as rides from './dispatch.service.js';

export async function setOnline(req: Request, res: Response) {
  const online = req.body?.online === true;
  if (online && !req.user.driver?.approved) throw fail(403, 'Compte en attente de validation par l’administrateur');
  await User.updateOne({ _id: req.user._id }, { 'driver.online': online });
  if (!online) {
    const offer = await Ride.findOne({ offeredTo: req.user._id, status: 'searching' });
    if (offer) await rides.refuse(offer._id, req.user._id);
  }
  res.json({ online });
}

export async function acceptRide(req: Request, res: Response) {
  res.json(await rides.accept(idOf(req.params.id), req.user._id));
}

export async function refuseRide(req: Request, res: Response) {
  await rides.refuse(idOf(req.params.id), req.user._id);
  res.json({ ok: true });
}

export async function updateStatus(req: Request, res: Response) {
  res.json(await rides.advance(idOf(req.params.id), req.user._id, req.body?.status));
}

export async function stats(req: Request, res: Response) {
  const [s] = await Ride.aggregate([
    { $match: { driver: req.user._id, status: { $in: DONE } } },
    { $group: { _id: null, rides: { $sum: 1 }, totalMillimes: { $sum: '$priceMillimes' }, km: { $sum: '$distanceKm' } } },
  ]);
  res.json(s ?? { rides: 0, totalMillimes: 0, km: 0 });
}
