import { createClerkClient, verifyToken } from '@clerk/backend';
import { env } from '../config/env.js';
import { fail } from './errors.js';

const secretKey = env.clerkSecretKey;
const clerk = createClerkClient({ secretKey });

export async function verifiedEmailFromClerk(token: unknown): Promise<string> {
  if (typeof token !== 'string' || !token) throw fail(401, 'Vérification manquante');
  if (!secretKey) throw fail(500, 'Configuration serveur incomplète (CLERK_SECRET_KEY)');

  let userId: string | undefined;
  try {
    // Selon la version de @clerk/backend : renvoie le contenu du jeton, ou { data, errors }
    const res = (await verifyToken(token, { secretKey })) as unknown as {
      sub?: string;
      data?: { sub?: string };
      errors?: unknown;
    };
    userId = res.errors ? undefined : (res.data?.sub ?? res.sub);
  } catch {
    userId = undefined;
  }
  if (!userId) throw fail(401, 'Vérification expirée, recommencez');

  let user;
  try {
    user = await clerk.users.getUser(userId);
  } catch (e) {
    console.error('Clerk getUser a échoué :', e);
    throw fail(502, 'Service de vérification indisponible, réessayez');
  }
  const email = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId) ?? user.emailAddresses[0];
  if (!email || email.verification?.status !== 'verified') throw fail(400, 'Adresse e-mail non vérifiée');
  return email.emailAddress.toLowerCase();
}