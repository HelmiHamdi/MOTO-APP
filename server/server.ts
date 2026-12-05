import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createServer } from './config/app.js';

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

const ok = (m: string) => console.log(`  ${c.green}✔${c.reset} ${m}`);
const warn = (m: string) => console.log(`  ${c.yellow}⚠${c.reset} ${m}`);
const fail = (m: string, hint?: string) => {
  console.error(`\n  ${c.red}✖ ${m}${c.reset}`);
  if (hint) console.error(`  ${c.dim}→ ${hint}${c.reset}`);
  console.error('');
};

function dbHint(message: string): string {
  if (/bad auth|authentication failed/i.test(message))
    return 'Utilisateur ou mot de passe incorrect dans MONGO_URI (.env). Vérifie-les dans Atlas → Database Users.';
  if (/ENOTFOUND|ECONNREFUSED|ETIMEOUT|ServerSelection|timed out/i.test(message))
    return 'Vérifie ta connexion Internet et ajoute ton IP dans Atlas → Network Access → IP Access List.';
  return 'Vérifie la valeur de MONGO_URI dans le fichier .env.';
}

console.log(`\n  ${c.bold}${c.cyan}MOTO-TN${c.reset} ${c.dim}· démarrage du serveur...${c.reset}\n`);

if (env.jwtSecret.length < 32) {
  fail('JWT_SECRET manquant ou trop court (32 caractères minimum)', 'Ajoute-le dans le fichier .env, puis relance le serveur.');
  process.exit(1);
}
if (!env.clerkSecretKey) {
  fail('CLERK_SECRET_KEY manquante', 'Copie la clé secrète (sk_test_...) depuis dashboard.clerk.com → API keys dans server/.env, puis relance.');
  process.exit(1);
}
ok('Configuration .env chargée');

try {
  const t0 = Date.now();
  await connectDB();
  ok(`MongoDB connecté ${c.dim}(base « ${mongoose.connection.name} », ${Date.now() - t0} ms)${c.reset}`);
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  fail(`Connexion MongoDB impossible : ${message}`, dbHint(message));
  process.exit(1);
}

mongoose.connection.on('disconnected', () => warn('MongoDB déconnecté'));
mongoose.connection.on('reconnected', () => ok('MongoDB reconnecté'));

const { server } = createServer();

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    fail(`Le port ${env.port} est déjà utilisé`, 'Ferme l’autre serveur (Ctrl + C dans son terminal) ou change PORT dans .env.');
  } else {
    fail(`Erreur serveur : ${err.message}`);
  }
  process.exit(1);
});

server.listen(env.port, () => {
  ok(`Serveur démarré sur le port ${c.bold}${env.port}${c.reset}`);
  if (!env.googleServerKey) warn('GOOGLE_SERVER_KEY absente : distances estimées (mode test)');

  console.log(`
  ${c.bold}API  ${c.reset} ${c.cyan}http://localhost:${env.port}/api${c.reset}
  ${c.bold}Admin${c.reset} ${c.cyan}http://localhost:${env.port}/admin${c.reset}
  ${c.dim}Ctrl + C pour arrêter${c.reset}
`);
});