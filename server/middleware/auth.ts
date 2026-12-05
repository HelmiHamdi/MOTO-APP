import type { RequestHandler } from 'express';
import { userFromToken } from '../utils/jwt.js';
import type { Role } from '../types/index.js';

export const auth = (...roles: Role[]): RequestHandler => async (req, res, next) => {
  const user = await userFromToken((req.headers.authorization || '').replace('Bearer ', ''));
  if (!user) return void res.status(401).json({ error: 'Session expirée ou compte bloqué' });
  if (roles.length && !roles.includes(user.role)) return void res.status(403).json({ error: 'Accès refusé' });
  req.user = user;
  next();
};
