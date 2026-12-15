// Chauffeur SIMULÉ pour tester l'application depuis le PC.
// Prérequis : npm i -D socket.io-client ; serveur démarré ; comptes créés par seed-drivers.ts
// Lancer : npx tsx src/simulate-driver.ts --at=35.800,10.590
//   --at   = votre position de départ (là où vous commandez la course)
//   --api  = adresse du serveur (défaut http://localhost:3000, ou variable API_URL)
//   --id   = e-mail du compte chauffeur (défaut chauffeur0001@seed.mototn.test)
import { io } from 'socket.io-client';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const API = arg('api') ?? process.env.API_URL ?? 'http://localhost:3000';
const EMAIL = arg('id') ?? 'chauffeur0001@seed.mototn.test';
const PASSWORD = 'Test1234!';
const [lat0, lng0] = (arg('at') ?? '').split(',').map(Number);
if (!Number.isFinite(lat0) || !Number.isFinite(lng0)) throw new Error('Utilisation : --at=LAT,LNG');

type Point = { lat: number; lng: number };
const home: Point = { lat: lat0, lng: lng0 };
let pos: Point = { ...home };
let token = '';
let busy = false;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function request(path: string, body: unknown) {
  const res = await fetch(`${API}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body ?? {}),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

// Déplace le chauffeur en ligne droite vers un point (1 pas par seconde)
async function drive(to: Point, ms: number) {
  const from = { ...pos };
  const steps = Math.max(1, Math.round(ms / 1000));
  for (let i = 1; i <= steps; i++) {
    pos = { lat: from.lat + ((to.lat - from.lat) * i) / steps, lng: from.lng + ((to.lng - from.lng) * i) / steps };
    await sleep(1000);
  }
}

async function main() {
  const session = await request('/auth/login', { identifier: EMAIL, password: PASSWORD });
  if (!session.token) throw new Error('Connexion impossible (compte non vérifié ?)');
  token = session.token;
  console.log(`Connecté : ${session.user.name}`);

  const socket = io(API, { auth: { token } });
  socket.on('connect', () => console.log('Socket connecté, en attente de courses…'));
  socket.on('connect_error', (e) => console.error('Socket :', e.message));

  // La position est envoyée toutes les 2 s, comme l'application chauffeur
  setInterval(() => socket.emit('location', pos), 2000);

  socket.on('ride:offer', async (ride: any) => {
    if (busy) return;
    busy = true;
    try {
      console.log(`Offre reçue (${ride.pickup?.address ?? 'départ'}) → acceptation dans 2 s`);
      await sleep(2000);
      await request(`/driver/rides/${ride._id}/accept`, {});
      console.log('Course acceptée, en route vers le client');
      await drive(ride.pickup, 6000);
      await request(`/driver/rides/${ride._id}/status`, { status: 'arrived' });
      console.log('Arrivé chez le client');
      await sleep(3000);
      await request(`/driver/rides/${ride._id}/status`, { status: 'started' });
      console.log('Course démarrée');
      await drive(ride.dropoff, 10000);
      await request(`/driver/rides/${ride._id}/status`, { status: 'completed' });
      console.log('Course terminée, le client peut confirmer son arrivée');
    } catch (e: any) {
      console.error('Course interrompue :', e.message);
    } finally {
      pos = { ...home }; // retour au point de départ pour la course suivante
      busy = false;
    }
  });
}

main().catch((e) => { console.error(e); process.exitCode = 1; });