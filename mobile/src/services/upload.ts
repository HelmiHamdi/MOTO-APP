import { storage } from '@/services/storage';
import type { DriverVehicle } from '@/services/api';

// Même adresse du serveur que dans services/http.ts (adaptez le nom de la variable si besoin)
const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';

export type Picked = { uri: string; name: string; type: string };

/** Envoi multipart (photos de documents + infos véhicule) : `request` ne gère que le JSON */
export async function uploadDriverDocs(fields: Record<string, string | Picked | undefined>): Promise<DriverVehicle> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    if (!v) continue;
    form.append(k, typeof v === 'string' ? v : ({ uri: v.uri, name: v.name, type: v.type } as any));
  }
  const token = await storage.getToken();
  const res = await fetch(`${BASE}/driver/documents`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? data?.message ?? 'Envoi impossible, réessayez');
  return data;
}