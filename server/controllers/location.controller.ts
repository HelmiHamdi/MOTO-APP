// Position du chauffeur en temps réel
import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { inTunisia } from '../utils/geo.js';
import { emitTo, emitAdmins } from '../utils/emit.js';

export async function updateLocation(driverId: string, pos: any) {
  const lat = Number(pos?.lat), lng = Number(pos?.lng);
  if (!inTunisia({ lat, lng })) return;
  const d = await User.findOneAndUpdate(
    // pendant une course, on continue le suivi même si le chauffeur a été passé hors ligne
    { _id: driverId, blocked: false, $or: [{ 'driver.online': true }, { 'driver.currentRide': { $ne: null } }] },
    { 'driver.location': { type: 'Point', coordinates: [lng, lat] }, 'driver.locationAt': new Date() },
    { returnDocument: 'after' },
  );
  if (!d) return;
  const payload = { driverId, name: d.name, lat, lng, busy: !!d.driver?.currentRide };
  emitAdmins('driver:location', payload);
  if (d.driver?.currentRide) {
    const ride = await Ride.findById(d.driver.currentRide).select('client status');
    // le client ne suit le chauffeur qu'après acceptation de la course
    if (ride && ride.status !== 'searching') emitTo(ride.client, 'driver:location', payload);
  }
}

// Même mise à jour par HTTP : utilisée quand l'application est en arrière-plan
export async function postLocation(req: Request, res: Response) {
  await updateLocation(req.user.id, req.body);
  res.json({ ok: true });
}