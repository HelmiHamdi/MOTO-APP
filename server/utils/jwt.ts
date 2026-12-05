import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export const sign = (id: string) => jwt.sign({ id }, env.jwtSecret, { expiresIn: '30d' });

export async function userFromToken(token: string) {
  try {
    const { id } = jwt.verify(token, env.jwtSecret) as { id: string };
    const user = await User.findById(id);
    return user && !user.blocked ? user : null;
  } catch {
    return null;
  }
}
