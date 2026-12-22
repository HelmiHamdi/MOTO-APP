// Chauffeurs FICTIFS pour les tests uniquement.
//
// Tous les chauffeurs de test, gardés actifs :
//   npx tsx --env-file=.env scripts/seed-drivers.ts --keepalive
// Ajouter 40 chauffeurs autour de votre position :
//   npx tsx --env-file=.env scripts/seed-drivers.ts --at=35.800,10.590 --keepalive
// UN SEUL chauffeur (chauffeur0001), pour tester avec simulate-driver.ts :
//   npx tsx --env-file=.env scripts/seed-drivers.ts --solo            (moto)
//   npx tsx --env-file=.env scripts/seed-drivers.ts --solo --car      (voiture)
// Effacer tous les chauffeurs de test :
//   npx tsx --env-file=.env scripts/seed-drivers.ts --clean
//
// --keepalive garde les positions "fraîches" toutes les 10 s (sinon le dispatch
// ignore les chauffeurs). Laissez le script tourner, Ctrl+C pour arrêter.
// Avec --solo, le simulateur envoie lui-même sa position : pas besoin de --keepalive.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

const DOMAIN = '@seed.mototn.test';
const PASSWORD = 'Test1234!';
const SEED_EMAIL = { $regex: '@seed\\.mototn\\.test$' };
const has = (flag: string) => process.argv.includes(flag);

// [ville, latitude, longitude, nombre, rayon en km] — centres placés vers l'intérieur des terres
const CITIES: [string, number, number, number, number][] = [
  ['Sousse', 35.825, 10.615, 740, 3],
  ['Cité Riadh', 35.800, 10.590, 60, 1.5], // coordonnées approximatives : à ajuster avec Google Maps
  ['Hammam Sousse', 35.858, 10.580, 181, 1.5],
  ['Akouda', 35.871, 10.565, 96, 1],
  ['Kalaa Kebira', 35.870, 10.535, 96, 1.5],
  ['Msaken', 35.730, 10.580, 120, 2],
  ['Tunis', 36.806, 10.170, 302, 5],
  ['Ariana', 36.866, 10.165, 96, 2],
  ['Ben Arous', 36.747, 10.222, 96, 2],
  ['Manouba', 36.810, 10.096, 72, 2],
  ['Nabeul', 36.458, 10.725, 72, 1.5],
  ['Bizerte', 37.265, 9.855, 72, 1.5],
  ['Beja', 36.727, 9.182, 48, 2],
  ['Jendouba', 36.501, 8.780, 48, 2],
  ['Le Kef', 36.174, 8.705, 48, 2],
  ['Siliana', 36.084, 9.371, 36, 2],
  ['Zaghouan', 36.403, 10.143, 36, 2],
  ['Monastir', 35.765, 10.800, 120, 1.5],
  ['Mahdia', 35.505, 11.035, 72, 1],
  ['Kairouan', 35.678, 10.096, 96, 2],
  ['Sfax', 34.750, 10.735, 181, 4],
  ['Kasserine', 35.167, 8.836, 48, 2],
  ['Sidi Bouzid', 35.038, 9.485, 48, 2],
  ['Gafsa', 34.425, 8.784, 60, 2],
  ['Tozeur', 33.919, 8.134, 36, 1.5],
  ['Kebili', 33.704, 8.969, 36, 1.5],
  ['Gabes', 33.882, 10.082, 72, 1.5],
  ['Medenine', 33.355, 10.505, 48, 2],
  ['Djerba', 33.835, 10.870, 60, 3],
  ['Tataouine', 32.930, 10.451, 36, 2],
];

// Position exacte de test : --at=latitude,longitude
const at = process.argv.find((a) => a.startsWith('--at='))?.slice(5).split(',').map(Number);
const hasAt = at?.length === 2 && at.every(Number.isFinite);
if (hasAt) CITIES.push(['Position test', at![0], at![1], 40, 1.5]);

// --solo : un seul chauffeur (chauffeur0001), placé sur --at (ou Cité Riadh par défaut)
const solo = has('--solo');
if (solo) CITIES.splice(0, CITIES.length, ['Solo', hasAt ? at![0] : 35.800, hasAt ? at![1] : 10.590, 1, 0]);

const FIRST = ['Ahmed', 'Mohamed', 'Youssef', 'Ali', 'Sami', 'Karim', 'Walid', 'Nizar', 'Hatem', 'Aymen', 'Bilel', 'Seif'];
const LAST = ['Ben Ali', 'Trabelsi', 'Jlassi', 'Gharbi', 'Mejri', 'Ayari', 'Hammami', 'Sassi', 'Dridi', 'Chebbi'];
const MOTOS = ['Forza Cub 110', 'Yamaha Crypton', 'Peugeot 103', 'Sym Symphony', 'Honda Wave'];
const CARS = ['Kia Picanto', 'Renault Symbol', 'Peugeot 208', 'Hyundai Accent'];

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

// Point aléatoire dans un cercle ; GeoJSON = [longitude, latitude]
function around(lat: number, lng: number, km: number) {
  const r = (km / 111) * Math.sqrt(Math.random());
  const a = Math.random() * 2 * Math.PI;
  return [lng + (r * Math.cos(a)) / Math.cos((lat * Math.PI) / 180), lat + r * Math.sin(a)];
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI manquant');
  await mongoose.connect(uri);

  // Ne supprime que les comptes créés par ce script
  const removed = await User.deleteMany({ role: 'driver', email: SEED_EMAIL });
  console.log(`${removed.deletedCount} anciens chauffeurs de test supprimés`);
  if (has('--clean')) return;

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const drivers = [];
  let n = 0;
  for (const [city, lat, lng, count, km] of CITIES) {
    for (let i = 0; i < count; i++) {
      n++;
      const id = String(n).padStart(4, '0');
      const firstName = pick(FIRST);
      const lastName = pick(LAST);
      // En mode solo le type est fixe (sinon la course pourrait ne jamais correspondre)
      const vehicleType = solo ? (has('--car') ? 'car' : 'moto') : Math.random() < 0.5 ? 'car' : 'moto';
      drivers.push({
        role: 'driver' as const,
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
        email: `chauffeur${id}${DOMAIN}`,
        emailVerified: true,
        phone: `1000${id}`, // numéros fictifs
        passwordHash,
        driver: {
          cin: `0000${id}`,
          license: `TEST-${id}`,
          vehicleType,
          motoModel: pick(vehicleType === 'car' ? CARS : MOTOS), // sert aussi pour le modèle de voiture
          plate: `TEST ${id}`,
          docs: { cin: 'test', license: 'test', registration: 'test', insurance: 'test' },
          approved: true,
          online: true,
          location: { type: 'Point' as const, coordinates: around(lat, lng, km) },
          locationAt: new Date(),
        },
      });
    }
    console.log(`${city} : ${count}`);
  }
  await User.insertMany(drivers);
  await User.createIndexes();
  console.log(`${drivers.length} chauffeur(s) de test créé(s)`);

  if (has('--keepalive')) {
    console.log('Chauffeurs actifs, Ctrl+C pour arrêter');
    setInterval(() => {
      User.updateMany({ role: 'driver', email: SEED_EMAIL }, { 'driver.locationAt': new Date() }).catch(console.error);
    }, 10_000);
    await new Promise(() => {}); // ne se termine jamais
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());