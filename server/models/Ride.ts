import { Schema, model } from 'mongoose';
import { tripFields } from './trip.js';
import type { RideStatus } from '../types/index.js';

export const STATUSES: RideStatus[] = ['searching', 'accepted', 'arrived', 'started', 'completed', 'confirmed', 'disputed', 'cancelled', 'no_driver'];
export const ACTIVE: RideStatus[] = ['searching', 'accepted', 'arrived', 'started', 'completed'];
export const DONE: RideStatus[] = ['completed', 'confirmed', 'disputed'];

const rideSchema = new Schema({
  ...tripFields,
  driver: { type: Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: STATUSES, default: 'searching' },
  offeredTo: { type: Schema.Types.ObjectId, ref: 'User' },
  offerExpiresAt: Date,
  refusedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  activeClient: { type: Schema.Types.ObjectId }, // une seule course active par client
  feedback: { ok: Boolean, comment: String, rating: Number, at: Date },
  adminNote: String,
  events: [{ _id: false, status: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });

rideSchema.index({ activeClient: 1 }, { unique: true, sparse: true });
rideSchema.index({ client: 1, createdAt: -1 });
rideSchema.index({ driver: 1, createdAt: -1 });

export const Ride = model('Ride', rideSchema);
