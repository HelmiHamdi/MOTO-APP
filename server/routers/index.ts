import { Router } from 'express';
import { env } from '../config/env.js';
import { authRouter } from './auth.routes.js';
import { rideRouter } from './ride.routes.js';
import { driverRouter } from './driver.routes.js';
import { adminRouter } from './admin.routes.js';

export const api = Router();
api.get('/public-config', (req, res) => void res.json({ mapsKey: env.googleBrowserKey, pricePerKm: env.pricePerKm }));
api.use(authRouter);
api.use(rideRouter);
api.use('/driver', driverRouter);
api.use('/admin', adminRouter);
