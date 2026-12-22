import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Ride, DONE } from '../models/Ride.js';
import { idOf, str } from '../utils/validators.js';
import { fail } from '../utils/errors.js';
import * as rides from './dispatch.service.js';

const DOC_KEYS = ['cin', 'license', 'registration', 'insurance'] as const;
const docsOk = (d?: Record<string, string | undefined>) => !!(d?.cin && d?.license && d?.registration);

export async function setOnline(req: Request, res: Response) {
  const online = req.body?.online === true;
  if (online && !docsOk(req.user.driver?.docs as any)) throw fail(403, 'Ajoutez vos documents (CIN, permis, carte grise) pour passer disponible');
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

/* ---------- Documents + informations du véhicule ---------- */
export async function myVehicle(req: Request, res: Response) {
  const d = req.user.driver;
  res.json({
    vehicleType: d?.vehicleType ?? 'moto', model: d?.motoModel, plate: d?.plate, color: d?.color, year: d?.year,
    docs: Object.fromEntries(DOC_KEYS.map((k) => [k, !!d?.docs?.[k]])),
    docsComplete: docsOk(d?.docs as any), approved: !!d?.approved,
  });
}

export async function uploadDocuments(req: Request, res: Response) {
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
  const b = req.body ?? {};
  const set: Record<string, unknown> = {};

  // Un nouvel envoi retire l'approbation : interdit pendant une course ou une demande
  if (req.user.driver?.currentRide) throw fail(409, 'Terminez la course en cours avant de modifier vos documents');

  for (const k of DOC_KEYS) if (files[k]?.[0]) set[`driver.docs.${k}`] = files[k][0].filename;
  if (b.vehicleType === 'moto' || b.vehicleType === 'car') set['driver.vehicleType'] = b.vehicleType;
  if (b.model) set['driver.motoModel'] = str(b.model, 'modèle du véhicule', 60);
  if (b.plate) set['driver.plate'] = str(b.plate, 'immatriculation', 30);
  if (b.color) set['driver.color'] = str(b.color, 'couleur', 30);
  if (b.year) {
    const y = Number(b.year);
    if (!Number.isInteger(y) || y < 1980 || y > new Date().getFullYear() + 1) throw fail(400, 'Année invalide');
    set['driver.year'] = y;
  }
  if (!Object.keys(set).length) throw fail(400, 'Aucune donnée reçue (images JPG/PNG de 5 Mo maximum)');
  if (Object.keys(set).some((k) => k.startsWith('driver.docs.'))) set['driver.docsAt'] = new Date();

  await User.updateOne({ _id: req.user._id }, set);
  // Un changement de documents ou de véhicule doit être revalidé par l'admin
  await User.updateOne({ _id: req.user._id }, { 'driver.approved': false, 'driver.online': false });
  return myVehicle({ ...req, user: await User.findById(req.user._id) } as Request, res);
}

/* ---------- Revenus ---------- */
const tunisDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis' }).format(d); // YYYY-MM-DD

export async function earnings(req: Request, res: Response) {
  const since = new Date(Date.now() - 40 * 86_400_000);
  const [byDay, [all]] = await Promise.all([
    Ride.aggregate([
      { $match: { driver: req.user._id, status: { $in: DONE }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Africa/Tunis' } }, millimes: { $sum: '$priceMillimes' }, rides: { $sum: 1 } } },
    ]),
    Ride.aggregate([
      { $match: { driver: req.user._id, status: { $in: DONE } } },
      { $group: { _id: null, millimes: { $sum: '$priceMillimes' }, rides: { $sum: 1 }, km: { $sum: '$distanceKm' } } },
    ]),
  ]);
  const map = new Map(byDay.map((d) => [d._id as string, d]));
  const day = (k: string) => map.get(k) ?? { millimes: 0, rides: 0 };

  const today = tunisDay(new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = tunisDay(new Date(Date.now() - (6 - i) * 86_400_000));
    return { date: key, ...day(key) };
  });
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7; // lundi = 0
  const sum = (from: string) => [...map.entries()].filter(([k]) => k >= from).reduce((a, [, v]) => ({ millimes: a.millimes + v.millimes, rides: a.rides + v.rides }), { millimes: 0, rides: 0 });
  const weekStart = tunisDay(new Date(new Date(`${today}T12:00:00Z`).getTime() - dow * 86_400_000));

  res.json({
    today: day(today),
    week: sum(weekStart),
    month: sum(`${today.slice(0, 8)}01`),
    total: { millimes: all?.millimes ?? 0, rides: all?.rides ?? 0, km: all?.km ?? 0 },
    days,
  });
}