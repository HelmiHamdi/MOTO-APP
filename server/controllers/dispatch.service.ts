// Logique des courses : chauffeur le plus proche (du bon type de véhicule) et changements d'état
import { Ride, ACTIVE } from '../models/Ride.js';
import { User, type IUser } from '../models/User.js';
import { env } from '../config/env.js';
import { fail } from '../utils/errors.js';
import { emitTo, emitAdmins } from '../utils/emit.js';
import { pushTo } from '../utils/push.js';
import type { RideStatus, UserDoc } from '../types/index.js';

type Id = unknown;

// Rayon maximal de recherche. $geoNear trie par distance : le plus proche est toujours proposé en premier.
// Les zones rurales (sud, nord-ouest) ont besoin d'un rayon large. Réglable avec MAX_RADIUS_KM.
const MAX_RADIUS_KM = Number(process.env.MAX_RADIUS_KM) || Math.max(env.radiusKm, 30);

const LABEL = { moto: 'Moto', car: 'Voiture' } as const;
const dt = (m?: number | null) => `${((m ?? 0) / 1000).toFixed(3)} DT`;

export async function view(rideId: Id) {
  return Ride.findById(rideId)
    .populate('client', 'name phone')
    .populate('driver', 'name phone driver.motoModel driver.plate driver.vehicleType driver.color driver.location')
    .lean<any>();
}

export async function broadcast(rideId: Id) {
  const ride = await view(rideId);
  if (!ride) return null;
  emitTo(ride.client._id, 'ride:update', ride);
  if (ride.driver) emitTo(ride.driver._id, 'ride:update', ride);
  emitAdmins('ride:update', ride);
  return ride;
}

// Notification push au client selon l'état de la course (en plus du socket)
const CLIENT_PUSH: Partial<Record<RideStatus, [string, string]>> = {
  accepted: ['Chauffeur trouvé 🎉', 'Votre chauffeur est en route.'],
  arrived: ['Votre chauffeur est arrivé', 'Il vous attend au point de départ.'],
  completed: ['Course terminée', 'Merci ! Confirmez votre arrivée dans l’application.'],
  no_driver: ['Aucun chauffeur disponible', 'Réessayez dans quelques minutes.'],
};
async function notifyClient(ride: any) {
  const msg = ride && CLIENT_PUSH[ride.status as RideStatus];
  if (msg) await pushTo(ride.client._id, msg[0], msg[1], { rideId: String(ride._id), status: ride.status });
}

const freeDriver = (id: Id, rideId: Id) =>
  User.updateOne({ _id: id as string, 'driver.currentRide': rideId as string }, { $unset: { 'driver.currentRide': 1 } });

export async function dispatch(rideId: Id) {
  const ride = await Ride.findOne({ _id: rideId as string, status: 'searching', offeredTo: null });
  if (!ride?.pickup) return;
  const vehicleType = (ride as any).vehicleType === 'car' ? 'car' : 'moto';
  const candidates = await User.aggregate<IUser & { _id: string; meters: number }>([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [ride.pickup.lng, ride.pickup.lat] },
        key: 'driver.location',
        distanceField: 'meters',
        maxDistance: MAX_RADIUS_KM * 1000,
        spherical: true,
        query: {
          _id: { $nin: ride.refusedBy },
          role: 'driver', blocked: false,
          'driver.approved': true, 'driver.online': true, 'driver.currentRide': null,
          // anciens chauffeurs sans type = moto
          'driver.vehicleType': vehicleType === 'moto' ? { $in: ['moto', null] } : 'car',
          'driver.locationAt': { $gte: new Date(Date.now() - env.locationFreshSec * 1000) },
        },
      },
    },
    { $limit: 5 },
  ]);
  for (const c of candidates) {
    // Réservation atomique : une seule demande à la fois par chauffeur
    const locked = await User.updateOne({ _id: c._id, 'driver.currentRide': null }, { 'driver.currentRide': ride._id });
    if (!locked.modifiedCount) continue;
    const offered = await Ride.findOneAndUpdate(
      { _id: ride._id, status: 'searching', offeredTo: null },
      { offeredTo: c._id, offerExpiresAt: new Date(Date.now() + env.offerTimeoutSec * 1000) },
      { returnDocument: 'after' },
    );
    if (!offered) return void (await freeDriver(c._id, ride._id));
    const km = c.meters / 1000;
    emitTo(c._id, 'ride:offer', { ...(await view(ride._id)), pickupDistanceKm: km });
    await pushTo(c._id, `Nouvelle course ${LABEL[vehicleType]} · ${dt(ride.priceMillimes)}`,
      `Client à ${km.toFixed(1)} km. Ouvrez l’application pour accepter.`, { rideId: String(ride._id), type: 'offer' });
    return;
  }
}

export async function refuse(rideId: Id, driverId: Id) {
  const r = await Ride.findOneAndUpdate(
    { _id: rideId as string, status: 'searching', offeredTo: driverId as string },
    { $unset: { offeredTo: 1, offerExpiresAt: 1 }, $addToSet: { refusedBy: driverId as string } },
  );
  if (!r) return false;
  await freeDriver(driverId, rideId);
  emitTo(driverId, 'ride:offer-closed', { rideId: String(rideId) });
  await dispatch(rideId);
  return true;
}

export async function accept(rideId: Id, driverId: Id) {
  const r = await Ride.findOneAndUpdate(
    { _id: rideId as string, status: 'searching', offeredTo: driverId as string, offerExpiresAt: { $gt: new Date() } },
    { status: 'accepted', driver: driverId as string, $unset: { offeredTo: 1, offerExpiresAt: 1 }, $push: { events: { status: 'accepted' } } },
  );
  if (!r) throw fail(409, "Cette demande n'est plus disponible");
  const ride = await broadcast(rideId);
  await notifyClient(ride);
  return ride;
}

const PREVIOUS: Partial<Record<RideStatus, RideStatus>> = { arrived: 'accepted', started: 'arrived', completed: 'started' };

export async function advance(rideId: Id, driverId: Id, status: RideStatus) {
  const previous = Object.hasOwn(PREVIOUS, status) ? PREVIOUS[status] : undefined;
  if (!previous) throw fail(400, 'Statut invalide');
  const r = await Ride.findOneAndUpdate(
    { _id: rideId as string, driver: driverId as string, status: previous },
    { status, $push: { events: { status } } },
  );
  if (!r) throw fail(409, 'Action impossible dans cet état');
  if (status === 'completed') await freeDriver(driverId, rideId);
  const ride = await broadcast(rideId);
  await notifyClient(ride);
  return ride;
}

export async function close(rideId: Id, filter: Record<string, unknown>, status: RideStatus, extra: Record<string, unknown> = {}) {
  const before = await Ride.findOneAndUpdate(
    { _id: rideId as string, ...filter },
    { status, ...extra, $unset: { activeClient: 1, offeredTo: 1, offerExpiresAt: 1 }, $push: { events: { status } } },
  );
  if (!before) throw fail(409, 'Action impossible dans cet état');
  for (const id of [before.driver, before.offeredTo].filter(Boolean)) await freeDriver(id, rideId);
  if (before.offeredTo) emitTo(before.offeredTo, 'ride:offer-closed', { rideId: String(rideId) });
  const ride = await broadcast(rideId);
  await notifyClient(ride);
  // Course annulée alors qu'un chauffeur l'avait acceptée : on le prévient
  if (status === 'cancelled' && before.driver) await pushTo(before.driver, 'Course annulée', 'La course a été annulée.', { rideId: String(rideId) });
  return ride;
}

export async function tick() {
  const searching = await Ride.find({ status: 'searching' }).select('offeredTo offerExpiresAt createdAt');
  for (const r of searching) {
    try {
      if (r.offeredTo) {
        if (r.offerExpiresAt! < new Date()) await refuse(r._id, r.offeredTo);
      } else if (Date.now() - r.createdAt.getTime() > env.searchTimeoutSec * 1000) {
        await close(r._id, { status: 'searching', offeredTo: null }, 'no_driver');
      } else {
        await dispatch(r._id);
      }
    } catch (e: any) {
      if (e.status !== 409) console.error(e);
    }
  }
}

export const activeFor = (user: UserDoc) => user.role === 'client'
  ? Ride.findOne({ client: user._id, status: { $in: ACTIVE } })
  : Ride.findOne({ driver: user._id, status: { $in: ['accepted', 'arrived', 'started'] } });