// Actions du client
import type { Request, Response } from 'express';
import { Quote } from '../models/Quote.js';
import { Ride } from '../models/Ride.js';
import { route, geocode, fare } from '../utils/geo.js';
import { str, placeOf, idOf } from '../utils/validators.js';
import { fail } from '../utils/errors.js';
import * as rides from './dispatch.service.js';

export async function searchAddress(req: Request, res: Response) {
  res.json(await geocode(str(req.query.q, 'adresse', 200)));
}

export async function createQuote(req: Request, res: Response) {
  const pickup = placeOf(req.body?.pickup), dropoff = placeOf(req.body?.dropoff);
  const vehicleType = req.body?.vehicleType === 'car' ? 'car' : 'moto';
  const r = await route(pickup, dropoff);
  if (r.distanceKm < 0.2) throw fail(400, 'Trajet trop court');
  const distanceKm = Math.round(r.distanceKm * 1000) / 1000;
  const quote = await Quote.create({ client: req.user._id, vehicleType, pickup, dropoff, distanceKm, durationMin: Math.ceil(r.durationMin), priceMillimes: fare(distanceKm, vehicleType), path: r.path });
  res.status(201).json({ ...quote.toObject(), estimated: r.estimated });
}

export async function createRide(req: Request, res: Response) {
  const quote = await Quote.findOne({ _id: idOf(req.body?.quoteId), client: req.user._id }).lean();
  if (!quote) throw fail(410, 'Devis expiré, recalculez le tarif');
  const { _id, createdAt, __v, ...trip } = quote;
  const ride = await Ride.create({ ...trip, activeClient: req.user._id, events: [{ status: 'searching' }] });
  await Quote.deleteOne({ _id });
  await rides.dispatch(ride._id);
  res.status(201).json(await rides.view(ride._id));
}

export async function cancelRide(req: Request, res: Response) {
  res.json(await rides.close(idOf(req.params.id), { client: req.user._id, status: { $in: ['searching', 'accepted', 'arrived'] } }, 'cancelled'));
}

// « Êtes-vous bien arrivé ? » OK ou NON
export async function sendFeedback(req: Request, res: Response) {
  const { ok, comment, rating } = req.body ?? {};
  if (typeof ok !== 'boolean') throw fail(400, 'Réponse OK ou NON requise');
  const feedback = {
    ok,
    comment: String(comment ?? '').slice(0, 500),
    rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
    at: new Date(),
  };
  res.json(await rides.close(idOf(req.params.id), { client: req.user._id, status: 'completed' }, ok ? 'confirmed' : 'disputed', { feedback }));
}

export async function history(req: Request, res: Response) {
  const field = req.user.role === 'driver' ? 'driver' : 'client';
  res.json(await Ride.find({ [field]: req.user._id }).sort({ createdAt: -1 }).limit(100)
    .select('-path -refusedBy').populate('client driver', 'name phone').lean());
}