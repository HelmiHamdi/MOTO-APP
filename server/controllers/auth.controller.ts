import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { sign } from '../utils/jwt.js';
import { fail } from '../utils/errors.js';
import { str, phoneOf } from '../utils/validators.js';
import { activeFor, view } from './dispatch.service.js';
import { verifiedEmailFromClerk } from '../utils/clerk.js';
import type { UserDoc } from '../types/index.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailOf = (v: unknown) => {
  const e = String(v ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(e) || e.length > 120) throw fail(400, 'Adresse e-mail invalide');
  return e;
};

const passwordOf = (v: unknown, label = 'mot de passe') => {
  const p = str(v, label, 72);
  if (p.length < 6) throw fail(400, 'Mot de passe : 6 caractères minimum');
  return p;
};

export const publicUser = (u: UserDoc) => ({
  id: u.id, role: u.role,
  firstName: u.firstName, lastName: u.lastName, name: u.name,
  email: u.email, emailVerified: u.emailVerified, phone: u.phone,
  driver: u.role === 'driver' ? {
    approved: u.driver?.approved, online: u.driver?.online, plate: u.driver?.plate, motoModel: u.driver?.motoModel,
    vehicleType: u.driver?.vehicleType ?? 'moto',
    docsComplete: !!(u.driver?.docs?.cin && u.driver?.docs?.license && u.driver?.docs?.registration),
  } : undefined,
});

export const session = (user: UserDoc) => ({ token: sign(user.id), user: publicUser(user) });

/* ---------- Inscription : le compte est créé puis un OTP est envoyé ---------- */
export async function register(req: Request, res: Response) {
  const b = req.body ?? {};
  const role = b.role === 'driver' ? 'driver' : 'client';
  const password = passwordOf(b.password);
  const firstName = str(b.firstName, 'prénom', 50);
  const lastName = str(b.lastName, 'nom', 50);
  const email = emailOf(b.email);
  const phone = phoneOf(b.phone);

  if (await User.exists({ email })) throw fail(409, 'Cette adresse e-mail est déjà utilisée');
  if (await User.exists({ phone })) throw fail(409, 'Ce numéro est déjà utilisé');

  let driver;
  if (role === 'driver') {
    const cin = str(b.cin, 'CIN', 8);
    if (!/^\d{8}$/.test(cin)) throw fail(400, 'CIN : 8 chiffres');
    if (b.vehicleType !== 'moto' && b.vehicleType !== 'car') throw fail(400, 'Choisissez moto ou voiture');
    driver = {
      cin, license: str(b.license, 'permis'), vehicleType: b.vehicleType as 'moto' | 'car',
      motoModel: str(b.motoModel, 'modèle du véhicule', 60), plate: str(b.plate, 'immatriculation', 30),
      approved: false, online: false,
    };
  }
  await User.create({
    role, firstName, lastName, name: `${firstName} ${lastName}`, email, emailVerified: false, phone,
    passwordHash: await bcrypt.hash(password, 10), ...(driver && { driver }),
  });
  // Le code OTP est envoyé par Clerk depuis l'application
  res.status(201).json({ needsVerification: true, email });
}

/* ---------- Connexion : e-mail OU téléphone + mot de passe ---------- */
export async function login(req: Request, res: Response) {
  const id = String(req.body?.identifier ?? req.body?.email ?? req.body?.phone ?? '').trim();
  const query = id.includes('@') ? { email: id.toLowerCase() } : { phone: phoneOf(id) };
  const user = await User.findOne(query).select('+passwordHash');
  if (!user || !(await bcrypt.compare(String(req.body?.password ?? ''), user.passwordHash))) {
    throw fail(401, 'Identifiant ou mot de passe incorrect');
  }
  if (user.blocked) throw fail(403, 'Compte bloqué');
  if (user.email && !user.emailVerified) {
    return res.json({ needsVerification: true, email: user.email });
  }
  res.json(session(user));
}

/* ---------- Vérification e-mail via Clerk (après inscription) ---------- */
export async function verifyEmail(req: Request, res: Response) {
  const email = await verifiedEmailFromClerk(req.body?.clerkToken);
  const user = await User.findOneAndUpdate({ email }, { emailVerified: true }, { new: true });
  if (!user) throw fail(404, 'Aucun compte avec cette adresse e-mail');
  if (user.blocked) throw fail(403, 'Compte bloqué');
  res.json(session(user));
}

/* ---------- Mot de passe oublié : code vérifié par Clerk + nouveau mot de passe ---------- */
export async function resetPassword(req: Request, res: Response) {
  const password = passwordOf(req.body?.password, 'nouveau mot de passe');
  const email = await verifiedEmailFromClerk(req.body?.clerkToken);
  const user = await User.findOneAndUpdate(
    { email },
    { passwordHash: await bcrypt.hash(password, 10), passwordChangedAt: new Date(), emailVerified: true },
    { new: true },
  );
  if (!user) throw fail(404, 'Aucun compte avec cette adresse e-mail');
  if (user.blocked) throw fail(403, 'Compte bloqué');
  res.json(session(user));
}

/* ---------- Modifier le mot de passe (connecté) ---------- */
export async function changePassword(req: Request, res: Response) {
  const current = String(req.body?.currentPassword ?? '');
  const next = passwordOf(req.body?.newPassword, 'nouveau mot de passe');
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) throw fail(400, 'Mot de passe actuel incorrect');
  if (await bcrypt.compare(next, user.passwordHash)) throw fail(400, "Le nouveau mot de passe doit être différent de l'ancien");
  user.passwordHash = await bcrypt.hash(next, 10);
  user.passwordChangedAt = new Date();
  await user.save();
  res.json(session(user));
}

/* ---------- Profil ---------- */
export async function me(req: Request, res: Response) {
  const active = req.user.role === 'admin' ? null : await activeFor(req.user);
  const offer = req.user.role === 'driver' ? await Ride.findOne({ offeredTo: req.user._id, status: 'searching' }) : null;
  res.json({ user: publicUser(req.user), activeRide: active && (await view(active._id)), offer: offer && (await view(offer._id)) });
}

/* ---------- Notifications push : enregistre le jeton Expo de l'appareil ---------- */
export async function savePushToken(req: Request, res: Response) {
  const token = String(req.body?.token ?? '');
  if (token && !/^Expo(nent)?PushToken\[.+\]$/.test(token)) throw fail(400, 'Jeton invalide');
  // un appareil = un seul compte (évite de notifier l'ancien utilisateur après déconnexion)
  if (token) await User.updateMany({ pushToken: token, _id: { $ne: req.user._id } }, { $unset: { pushToken: 1 } });
  await User.updateOne({ _id: req.user._id }, token ? { pushToken: token } : { $unset: { pushToken: 1 } });
  res.json({ ok: true });
}