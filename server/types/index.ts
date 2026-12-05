import type { HydratedDocument } from 'mongoose';
import type { IUser } from '../models/User.js';

export type Role = 'client' | 'driver' | 'admin';
export type RideStatus =
  | 'searching' | 'accepted' | 'arrived' | 'started' | 'completed'
  | 'confirmed' | 'disputed' | 'cancelled' | 'no_driver';
export interface LatLng { lat: number; lng: number }
export interface Place extends LatLng { address?: string }
export type UserDoc = HydratedDocument<IUser>;

declare global {
  namespace Express {
    interface Request { user: UserDoc }
  }
}
