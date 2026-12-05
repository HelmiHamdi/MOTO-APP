import { Router } from 'express';
import * as c from '../controllers/ride.controller.js';
import { auth } from '../middleware/auth.js';

export const rideRouter = Router();
rideRouter.get('/geocode', auth('client'), c.searchAddress);
rideRouter.post('/quotes', auth('client'), c.createQuote);
rideRouter.post('/rides', auth('client'), c.createRide);
rideRouter.get('/rides', auth('client', 'driver'), c.history);
rideRouter.post('/rides/:id/cancel', auth('client'), c.cancelRide);
rideRouter.post('/rides/:id/feedback', auth('client'), c.sendFeedback);
