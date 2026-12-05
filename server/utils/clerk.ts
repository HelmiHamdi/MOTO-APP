import { createClerkClient, verifyToken } from '@clerk/backend';
import { fail } from './errors.js';


const secretKey = process.env.CLERK_SECRET_KEY;
const clerk = createClerkClient({ secretKey });

export async function verifiedEmailFromClerk(token: unknown): Promise<string> {
  if (typeof token !== 'string' || !token) throw fail(401, 'Vérification manquante');

  let userId: string;
  try {
    const payload = await verifyToken(token, { secretKey });
    userId = payload.sub;
  } catch {
    throw fail(401, 'Vérification expirée, recommencez');
  }

  const user = await clerk.users.getUser(userId);
  const email = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId) ?? user.emailAddresses[0];
  if (!email || email.verification?.status !== 'verified') throw fail(400, 'Adresse e-mail non vérifiée');
  return email.emailAddress.toLowerCase();
}