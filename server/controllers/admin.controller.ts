import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Ride, STATUSES, ACTIVE, DONE } from '../models/Ride.js';
import { str, idOf } from '../utils/validators.js';
import { fail } from '../utils/errors.js';
import { disconnectUser } from '../utils/emit.js';
import * as rides from './dispatch.service.js';
import type { RideStatus } from '../types/index.js';

export async function dashboard(req: Request, res: Response) {
  const [clients, drivers, online, active, disputes, done] = await Promise.all([
    User.countDocuments({ role: 'client' }),
    User.countDocuments({ role: 'driver' }),
    User.countDocuments({ role: 'driver', 'driver.online': true }),
    Ride.countDocuments({ status: { $in: ACTIVE } }),
    Ride.countDocuments({ status: 'disputed', adminNote: null }),
    Ride.aggregate([{ $match: { status: { $in: DONE } } }, { $group: { _id: null, n: { $sum: 1 }, total: { $sum: '$priceMillimes' } } }]),
  ]);
  res.json({ clients, drivers, online, active, disputes, completed: done[0]?.n ?? 0, totalMillimes: done[0]?.total ?? 0 });
}

export async function listUsers(req: Request, res: Response) {
  const role = req.query.role === 'driver' ? 'driver' : 'client';
  const users = await User.find({ role }).sort({ createdAt: -1 }).lean();
  const stats = await Ride.aggregate([
    { $match: { [role]: { $in: users.map((u) => u._id) } } },
    {
      $group: {
        _id: `$${role}`,
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $in: ['$status', DONE] }, 1, 0] } },
        disputed: { $sum: { $cond: [{ $eq: ['$status', 'disputed'] }, 1, 0] } },
        totalMillimes: { $sum: { $cond: [{ $in: ['$status', DONE] }, '$priceMillimes', 0] } },
        rating: { $avg: '$feedback.rating' },
      },
    },
  ]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  res.json(users.map((u) => ({ ...u, stats: byId.get(String(u._id)) ?? { total: 0, completed: 0, disputed: 0, totalMillimes: 0 } })));
}

export async function updateUser(req: Request, res: Response) {
  const user = await User.findById(idOf(req.params.id));
  if (!user || user.role === 'admin') throw fail(404, 'Utilisateur introuvable');
  const { approved, blocked } = req.body ?? {};
  if (typeof blocked === 'boolean') user.blocked = blocked;
  if (typeof approved === 'boolean' && user.role === 'driver') user.driver!.approved = approved;
  const stop = user.blocked || (user.role === 'driver' && !user.driver!.approved);
  if (stop && user.role === 'driver') user.driver!.online = false;
  await user.save();
  // Un compte bloqué ne doit pas laisser une course ouverte (l'autre personne resterait coincée)
  if (user.blocked) {
    const open: RideStatus[] = ['searching', 'accepted', 'arrived', 'started'];
    const mine = await Ride.find({ [user.role === 'driver' ? 'driver' : 'client']: user._id, status: { $in: open } }).select('_id');
    for (const r of mine) await rides.close(r._id, { status: { $in: open } }, 'cancelled');
  }
  if (stop && user.role === 'driver') {
    const offer = await Ride.findOne({ offeredTo: user._id, status: 'searching' });
    if (offer) await rides.refuse(offer._id, user._id);
  }
  if (user.blocked) disconnectUser(user.id);
  res.json({ ok: true });
}

export async function listRides(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  if (STATUSES.includes(req.query.status as RideStatus)) filter.status = req.query.status;
  for (const k of ['client', 'driver']) if (req.query[k]) filter[k] = idOf(req.query[k]);
  res.json(await Ride.find(filter).sort({ createdAt: -1 }).limit(200).select('-path').populate('client driver', 'name phone').lean());
}

export async function cancelRide(req: Request, res: Response) {
  res.json(await rides.close(idOf(req.params.id), { status: { $in: ACTIVE } }, 'cancelled'));
}

export async function addNote(req: Request, res: Response) {
  await Ride.updateOne({ _id: idOf(req.params.id) }, { adminNote: str(req.body?.note, 'note', 500) });
  res.json({ ok: true });
}

export async function liveDrivers(req: Request, res: Response) {
  res.json(await User.find({ role: 'driver', 'driver.online': true }).lean());
}