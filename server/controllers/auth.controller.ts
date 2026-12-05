import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { sign } from '../utils/jwt.js';
import { fail } from '../utils/errors.js';
import { str, phoneOf } from '../utils/validators.js';
import { activeFor, view } from './dispatch.service.js';
import type { UserDoc } from '../types/index.js';

const publicUser = (u: UserDoc) => ({
  id: u.id, role: u.role, name: u.name, phone: u.phone,
  driver: u.role === 'driver' ? { approved: u.driver?.approved, online: u.driver?.online, plate: u.driver?.plate, motoModel: u.driver?.motoModel } : undefined,
});

export async function register(req: Request, res: Response) {
  const b = req.body ?? {};
  const role = b.role === 'driver' ? 'driver' : 'client';
  const password = str(b.password, 'mot de passe', 72);
  if (password.length < 6) throw fail(400, 'Mot de passe : 6 caractères minimum');
  const name = str(b.name, 'nom'), phone = phoneOf(b.phone);
  let driver;
  if (role === 'driver') {
    const cin = str(b.cin, 'CIN', 8);
    if (!/^\d{8}$/.test(cin)) throw fail(400, 'CIN : 8 chiffres');
    driver = { cin, license: str(b.license, 'permis'), motoModel: str(b.motoModel, 'modèle moto'), plate: str(b.plate, 'immatriculation', 30), approved: false, online: false };
  }
  const user = await User.create({ role, name, phone, passwordHash: await bcrypt.hash(password, 10), ...(driver && { driver }) });
  res.status(201).json({ token: sign(user.id), user: publicUser(user) });
}

export async function login(req: Request, res: Response) {
  const user = await User.findOne({ phone: phoneOf(req.body?.phone) }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(String(req.body?.password ?? ''), user.passwordHash))) throw fail(401, 'Numéro ou mot de passe incorrect');
  if (user.blocked) throw fail(403, 'Compte bloqué');
  res.json({ token: sign(user.id), user: publicUser(user) });
}

export async function me(req: Request, res: Response) {
  const active = req.user.role === 'admin' ? null : await activeFor(req.user);
  const offer = req.user.role === 'driver' ? await Ride.findOne({ offeredTo: req.user._id, status: 'searching' }) : null;
  res.json({ user: publicUser(req.user), activeRide: active && (await view(active._id)), offer: offer && (await view(offer._id)) });
}
