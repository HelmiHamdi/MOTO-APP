import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import { auth } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(auth('admin'));
adminRouter.get('/stats', c.dashboard);
adminRouter.get('/users', c.listUsers);
adminRouter.patch('/users/:id', c.updateUser);
adminRouter.get('/rides', c.listRides);
adminRouter.post('/rides/:id/cancel', c.cancelRide);
adminRouter.post('/rides/:id/note', c.addNote);
adminRouter.get('/live', c.liveDrivers);
