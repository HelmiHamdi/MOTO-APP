import { Schema } from 'mongoose';

const place = { lat: { type: Number, required: true }, lng: { type: Number, required: true }, address: String };

// Champs communs au devis et à la course
export const tripFields = {
  client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  vehicleType: { type: String, enum: ['moto', 'car'], default: 'moto' }, // type de véhicule demandé
  pickup: place,
  dropoff: place,
  distanceKm: Number,
  durationMin: Number,
  priceMillimes: Number,
  path: [{ _id: false, latitude: Number, longitude: Number }],
} as const;