import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export const sign = (id: string) => jwt.sign({ id }, env.jwtSecret, { expiresIn: '30d' });

export async function userFromToken(token: string) {
  try {
    const { id, iat } = jwt.verify(token, env.jwtSecret) as { id: string; iat: number };
    const user = await User.findById(id);
    if (!user || user.blocked) return null;
    // Un changement de mot de passe invalide les anciennes sessions
    if (user.passwordChangedAt && iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
    return user;
  } catch {
    return null;
  }
}