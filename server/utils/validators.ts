import mongoose from 'mongoose';
import { fail } from './errors.js';
import { inTunisia } from './geo.js';
import type { Place } from '../types/index.js';

export function str(v: unknown, label: string, max = 100): string {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw fail(400, `Champ invalide : ${label}`);
  return v.trim();
}
export function phoneOf(v: unknown): string {
  const p = String(v ?? '').replace(/\s/g, '').replace(/^(\+216|00216)/, '');
  if (!/^[2-9]\d{7}$/.test(p)) throw fail(400, 'Numéro tunisien invalide (8 chiffres)');
  return p;
}
export function placeOf(p: any): Place {
  const out = { lat: Number(p?.lat), lng: Number(p?.lng), address: String(p?.address ?? '').slice(0, 200) };
  if (!inTunisia(out)) throw fail(400, 'Le départ et l’arrivée doivent être en Tunisie');
  return out;
}
export function idOf(v: unknown): string {
  if (typeof v !== 'string' || !mongoose.isValidObjectId(v)) throw fail(400, 'Identifiant invalide');
  return v;
}
