import { Router } from 'express';
import * as c from '../controllers/driver.controller.js';
import { auth } from '../middleware/auth.js';

export const driverRouter = Router();
driverRouter.use(auth('driver'));
driverRouter.post('/online', c.setOnline);
driverRouter.get('/stats', c.stats);
driverRouter.post('/rides/:id/accept', c.acceptRide);
driverRouter.post('/rides/:id/refuse', c.refuseRide);
driverRouter.post('/rides/:id/status', c.updateStatus);
