// Logique des courses : chauffeur le plus proche et changements d'état
import { Ride, ACTIVE } from '../models/Ride.js';
import { User, type IUser } from '../models/User.js';
import { env } from '../config/env.js';
import { fail } from '../utils/errors.js';
import { emitTo, emitAdmins } from '../utils/emit.js';
import type { RideStatus, UserDoc } from '../types/index.js';

type Id = unknown;

export async function view(rideId: Id) {
  return Ride.findById(rideId)
    .populate('client', 'name phone')
    .populate('driver', 'name phone driver.motoModel driver.plate driver.location')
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

const freeDriver = (id: Id, rideId: Id) =>
  User.updateOne({ _id: id as string, 'driver.currentRide': rideId as string }, { $unset: { 'driver.currentRide': 1 } });

export async function dispatch(rideId: Id) {
  const ride = await Ride.findOne({ _id: rideId as string, status: 'searching', offeredTo: null });
  if (!ride?.pickup) return;
  const candidates = await User.aggregate<IUser & { _id: string; meters: number }>([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [ride.pickup.lng, ride.pickup.lat] },
        key: 'driver.location',
        distanceField: 'meters',
        maxDistance: env.radiusKm * 1000,
        spherical: true,
        query: {
          _id: { $nin: ride.refusedBy },
          role: 'driver', blocked: false,
          'driver.approved': true, 'driver.online': true, 'driver.currentRide': null,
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
    emitTo(c._id, 'ride:offer', { ...(await view(ride._id)), pickupDistanceKm: c.meters / 1000 });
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
  return broadcast(rideId);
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
  return broadcast(rideId);
}

export async function close(rideId: Id, filter: Record<string, unknown>, status: RideStatus, extra: Record<string, unknown> = {}) {
  const before = await Ride.findOneAndUpdate(
    { _id: rideId as string, ...filter },
    { status, ...extra, $unset: { activeClient: 1, offeredTo: 1, offerExpiresAt: 1 }, $push: { events: { status } } },
  );
  if (!before) throw fail(409, 'Action impossible dans cet état');
  for (const id of [before.driver, before.offeredTo].filter(Boolean)) await freeDriver(id, rideId);
  if (before.offeredTo) emitTo(before.offeredTo, 'ride:offer-closed', { rideId: String(rideId) });
  return broadcast(rideId);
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
