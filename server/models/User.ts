import { Schema, model, type Types } from 'mongoose';
import type { Role } from '../types/index.js';

export interface IUser {
  role: Role;
  firstName: string;
  lastName: string;
  /** Nom complet, conservé pour compatibilité (dispatch, admin…) : rempli automatiquement */
  name: string;
  email?: string;
  emailVerified: boolean;
  phone: string;
  passwordHash: string;
  passwordChangedAt?: Date;
  /** Jeton Expo pour les notifications push (client et chauffeur) */
  pushToken?: string;
  blocked: boolean;
  driver?: {
    cin: string;
    license: string;
    /** 'moto' ou 'car' (absent = ancien chauffeur moto) */
    vehicleType?: 'moto' | 'car';
    /** Modèle du véhicule (moto ou voiture) */
    motoModel: string;
    plate: string;
    color?: string;
    year?: number;
    /** Noms des fichiers des documents (privés, visibles par l'admin uniquement) */
    docs?: { cin?: string; license?: string; registration?: string; insurance?: string };
    docsAt?: Date;
    approved: boolean;
    online: boolean;
    location?: { type: 'Point'; coordinates: number[] };
    locationAt?: Date;
    currentRide?: Types.ObjectId;
  };
  createdAt: Date;
}

const userSchema = new Schema<IUser>({
  role: { type: String, enum: ['client', 'driver', 'admin'], required: true },
  firstName: { type: String, trim: true, default: '' },
  lastName: { type: String, trim: true, default: '' },
  name: { type: String, required: true, trim: true },
  // sparse : les anciens comptes sans e-mail restent valides
  email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
  emailVerified: { type: Boolean, default: false },
  phone: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  passwordChangedAt: Date,
  pushToken: String,
  blocked: { type: Boolean, default: false },
  driver: {
    cin: String,
    license: String,
    vehicleType: { type: String, enum: ['moto', 'car'] },
    motoModel: String,
    plate: String,
    color: String,
    year: Number,
    docs: { cin: String, license: String, registration: String, insurance: String },
    docsAt: Date,
    approved: Boolean,
    online: Boolean,
    location: { type: { type: String, enum: ['Point'] }, coordinates: { type: [Number], default: undefined } },
    locationAt: Date,
    currentRide: { type: Schema.Types.ObjectId, ref: 'Ride' },
  },
}, { timestamps: true });

// Garde "name" synchronisé avec prénom + nom
userSchema.pre('validate', function () {
  if (this.firstName || this.lastName) this.name = `${this.firstName} ${this.lastName}`.trim();
});

userSchema.index({ 'driver.location': '2dsphere' });

export const User = model<IUser>('User', userSchema);