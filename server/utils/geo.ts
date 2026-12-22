import { env } from '../config/env.js';
import { fail } from './errors.js';
import type { LatLng } from '../types/index.js';

// Contour simplifié de la Tunisie [lng, lat] (marge côtière incluse)
const TUNISIA = [
  [8.60, 36.95], [9.20, 37.30], [9.85, 37.40], [10.30, 37.25], [10.40, 36.90],
  [11.08, 37.12], [11.20, 36.85], [10.75, 36.40], [10.60, 35.95], [11.20, 35.55],
  [11.20, 35.20], [10.95, 34.80], [11.35, 34.75], [11.30, 34.55], [10.55, 34.35],
  [10.15, 33.95], [10.75, 33.95], [11.10, 33.85], [11.25, 33.40], [11.60, 33.17],
  [11.45, 32.60], [10.80, 32.25], [10.75, 32.00], [10.25, 31.65], [10.20, 30.75], [9.52, 30.22],
  [9.05, 32.07], [8.33, 32.55], [7.50, 33.80], [7.50, 34.15], [8.25, 34.65],
  [8.25, 35.30], [8.35, 35.85], [8.15, 36.50], [8.60, 36.80],
];

export function inTunisia({ lat, lng }: LatLng) {
  let inside = false;
  for (let i = 0, j = TUNISIA.length - 1; i < TUNISIA.length; j = i++) {
    const [xi, yi] = TUNISIA[i];
    const [xj, yj] = TUNISIA[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function haversineKm(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export type VehicleType = 'moto' | 'car';
// Prix voiture = prix moto x CAR_FACTOR (1,8 par défaut, réglable dans .env)
const CAR_FACTOR = Number(process.env.CAR_FACTOR) || 1.8;
export const fare = (km: number, vehicleType: VehicleType = 'moto') => {
  const k = vehicleType === 'car' ? CAR_FACTOR : 1;
  return Math.max(Math.round(env.minFare * k), Math.round(km * env.pricePerKm * k));
};

// Serveurs publics OpenStreetMap : tests et faible trafic seulement.
// Nominatim : https://operations.osmfoundation.org/policies/nominatim/
const NOMINATIM_URL = process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org';
const OSRM_URL = process.env.OSRM_URL || 'https://router.project-osrm.org';
// Contact exigé par OpenStreetMap
const USER_AGENT = process.env.OSM_USER_AGENT || 'Ridengo/1.0 (contact: helmihamdi977@gmail.com)';

// File d'attente : au maximum 1 requête par seconde et par service
function limiter(delayMs = 1100) {
  let queue: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task);
    queue = result.catch(() => {}).then(() => new Promise((r) => setTimeout(r, delayMs)));
    return result;
  };
}
const nominatimQueue = limiter();
const osrmQueue = limiter();

async function getJson(url: URL): Promise<any> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
  // OSRM répond 400 avec { code: 'NoRoute' } quand aucun chemin n'existe
  if (!res.ok && res.status !== 400) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function route(from: LatLng, to: LatLng) {
  const url = new URL(`${OSRM_URL}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}`);
  url.searchParams.set('overview', 'full');
  url.searchParams.set('geometries', 'geojson');

  let data: any;
  try {
    data = await osrmQueue(() => getJson(url));
  } catch (e) {
    console.error('OSRM:', e);
    throw fail(502, 'Service d’itinéraire indisponible');
  }
  const r = data.routes?.[0];
  if (!r) throw fail(422, 'Aucun chemin trouvé');
  return {
    distanceKm: r.distance / 1000,
    durationMin: r.duration / 60,
    path: (r.geometry.coordinates as [number, number][]).map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
    estimated: false,
  };
}

type Found = { address: string; lat: number; lng: number };
const cache = new Map<string, Found[]>();

export async function geocode(text: string): Promise<Found[]> {
  const key = text.trim().toLowerCase();
  if (!key) return [];
  const known = cache.get(key);
  if (known) return known;

  const url = new URL(`${NOMINATIM_URL}/search`);
  Object.entries({ q: key, format: 'jsonv2', countrycodes: 'tn', limit: '5', 'accept-language': 'fr' })
    .forEach(([k, v]) => url.searchParams.set(k, v));

  let data: any;
  try {
    data = await nominatimQueue(() => getJson(url));
    if (!Array.isArray(data)) throw new Error('Réponse inattendue');
  } catch (e) {
    console.error('Nominatim:', e);
    throw fail(502, 'Service de recherche indisponible');
  }
  const results: Found[] = data
    .map((r: any) => ({ address: String(r.display_name), lat: Number(r.lat), lng: Number(r.lon) }))
    .filter(inTunisia);
  if (cache.size >= 500) cache.clear();
  cache.set(key, results);
  return results;
}

const reverseCache = new Map<string, string>();

export async function reverseGeocode({ lat, lng }: LatLng): Promise<string> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const known = reverseCache.get(key);
  if (known) return known;

  const url = new URL(`${NOMINATIM_URL}/reverse`);
  Object.entries({ lat: String(lat), lon: String(lng), format: 'jsonv2', zoom: '18', 'accept-language': 'fr' })
    .forEach(([k, v]) => url.searchParams.set(k, v));

  let data: any;
  try {
    data = await nominatimQueue(() => getJson(url));
  } catch (e) {
    console.error('Nominatim:', e);
    throw fail(502, 'Service de recherche indisponible');
  }
  const address = String(data.display_name || '');
  if (reverseCache.size >= 500) reverseCache.clear();
  if (address) reverseCache.set(key, address);
  return address;
}