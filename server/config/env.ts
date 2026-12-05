// Charge .env.local puis .env (la première valeur trouvée gagne)
for (const file of ['.env.local', '.env']) {
  try { process.loadEnvFile(file); } catch { /* fichier absent */ }
}

const num = (v: string | undefined, d: number) => (v ? Number(v) : d);

export const env = {
  port: num(process.env.PORT, 4000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/moto_tn',
  jwtSecret: process.env.JWT_SECRET ?? '',
  clerkSecretKey: process.env.CLERK_SECRET_KEY ?? '',
  googleServerKey: process.env.GOOGLE_SERVER_KEY ?? '',
  googleBrowserKey: process.env.GOOGLE_BROWSER_KEY ?? '',
  pricePerKm: num(process.env.PRICE_PER_KM_MILLIMES, 500),
  minFare: num(process.env.MIN_FARE_MILLIMES, 0),
  radiusKm: num(process.env.SEARCH_RADIUS_KM, 7),
  offerTimeoutSec: num(process.env.OFFER_TIMEOUT_SEC, 20),
  searchTimeoutSec: 120,
  locationFreshSec: 60,
};
