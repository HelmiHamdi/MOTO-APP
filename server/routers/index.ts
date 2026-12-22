import { Router } from 'express';
import { env } from '../config/env.js';
import { auth } from '../middleware/auth.js';
import { reverse } from '../controllers/geo.controller.js';
import { postLocation } from '../controllers/location.controller.js';
import { authRouter } from './auth.routes.js';
import { rideRouter } from './ride.routes.js';
import { driverRouter } from './driver.routes.js';
import { adminRouter } from './admin.routes.js';

export const api = Router();
api.get('/public-config', (req, res) => void res.json({ mapsKey: env.googleBrowserKey, pricePerKm: env.pricePerKm }));
api.get('/geo/reverse', auth('client'), (req, res, next) => { reverse(req, res).catch(next); });
api.post('/driver/location', auth('driver'), (req, res, next) => { postLocation(req, res).catch(next); });
api.use(authRouter);
api.use(rideRouter);
api.use('/driver', driverRouter);
api.use('/admin', adminRouter);