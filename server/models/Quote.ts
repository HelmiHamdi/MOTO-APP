import { Schema, model } from 'mongoose';
import { tripFields } from './trip.js';

// Devis calculé par le serveur, supprimé automatiquement après 10 minutes
const quoteSchema = new Schema({ ...tripFields, createdAt: { type: Date, default: Date.now, expires: 600 } });

export const Quote = model('Quote', quoteSchema);
