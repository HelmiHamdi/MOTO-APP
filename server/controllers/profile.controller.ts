import type { Request, Response } from 'express';
import { User } from '../models/User.js';
import { fail } from '../utils/errors.js';
import { str, phoneOf } from '../utils/validators.js';
import { session } from './auth.controller.js';

/* ---------- Modifier le profil (connecté) ---------- */
export async function updateProfile(req: Request, res: Response) {
  const b = req.body ?? {};
  const firstName = str(b.firstName, 'prénom', 50);
  const lastName = str(b.lastName, 'nom', 50);
  const phone = phoneOf(b.phone);

  const user = await User.findById(req.user._id);
  if (!user) throw fail(404, 'Utilisateur introuvable');
  if (await User.exists({ phone, _id: { $ne: user._id } })) throw fail(409, 'Ce numéro est déjà utilisé');

  // Liste blanche : rôle, e-mail et validation admin ne sont pas modifiables ici
  user.firstName = firstName;
  user.lastName = lastName;
  user.phone = phone;
  if (user.role === 'driver' && user.driver) {
    user.driver.motoModel = str(b.motoModel, 'modèle du véhicule', 60);
    user.driver.plate = str(b.plate, 'immatriculation', 30);
  }
  await user.save(); // "name" est recalculé par le modèle

  res.json(session(user));
}