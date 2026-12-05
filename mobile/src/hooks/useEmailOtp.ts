import { useCallback } from 'react';
import { isClerkAPIResponseError, useClerk, useSignIn, useSignUp } from '@clerk/clerk-expo';
// Si vous utilisez le nouveau paquet @clerk/expo (v3), remplacez la ligne ci-dessus par :
// import { isClerkAPIResponseError, useClerk, useSignIn, useSignUp } from '@clerk/expo/legacy';

const MAX_SENDS = 4; // 1 envoi initial + 3 renvois
const WINDOW_MS = 15 * 60 * 1000;

type Flow = { email: string } & ({ kind: 'signIn'; emailAddressId: string } | { kind: 'signUp' });

// Hors du hook : conservés même si l'on quitte puis rouvre l'écran
const sends: Record<string, number[]> = {};
const flow: { current: Flow | null } = { current: null };

const recentSends = (email: string) => (sends[email] ?? []).filter((t) => Date.now() - t < WINDOW_MS);
const record = (email: string) => { sends[email] = [...recentSends(email), Date.now()]; };
export const resendsLeft = (email: string) => Math.max(0, MAX_SENDS - recentSends(email).length);

function checkLimit(email: string) {
  const list = recentSends(email);
  if (list.length < MAX_SENDS) return;
  const minutes = Math.ceil((list[0] + WINDOW_MS - Date.now()) / 60000);
  throw new Error(`Limite d'envois atteinte. Réessayez dans ${minutes} min`);
}

/** Valeur aléatoire pour les champs exigés par Clerk (jamais réutilisée) */
const random = () => Math.random().toString(36).slice(2, 12);

/**
 * Envoi + vérification d'un code OTP par e-mail avec Clerk.
 * Clerk ne sert qu'à prouver que l'utilisateur possède l'adresse e-mail :
 *  - si l'e-mail existe déjà chez Clerk  → connexion par code (sign-in email_code)
 *  - sinon                               → création par code (sign-up email_code)
 * Après le code, getToken() donne un jeton Clerk à envoyer au serveur Moto TN.
 */
export function useEmailOtp() {
  const clerk = useClerk();
  const { signIn, setActive: setActiveSignIn, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setActiveSignUp, isLoaded: signUpLoaded } = useSignUp();

  const ready = signInLoaded && signUpLoaded && !!signIn && !!signUp;

  /** Envoie le code à l'adresse e-mail */
  const send = useCallback(async (email: string) => {
    if (!ready) throw new Error('Chargement en cours, réessayez');
    checkLimit(email); // limite atteinte : le dernier code reçu reste utilisable
    try {
      if (clerk.session) await clerk.signOut(); // repart d'un état propre
      flow.current = null;
      try {
        const { supportedFirstFactors } = await signIn!.create({ identifier: email });
        const factor = supportedFirstFactors?.find((f) => f.strategy === 'email_code') as { emailAddressId: string } | undefined;
        if (!factor) throw new Error("La connexion par code e-mail n'est pas activée dans Clerk");
        await signIn!.prepareFirstFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId });
        flow.current = { email, kind: 'signIn', emailAddressId: factor.emailAddressId };
      } catch (e) {
        if (!isClerkAPIResponseError(e) || e.errors[0]?.code !== 'form_identifier_not_found') throw e;
        await signUp!.create({ emailAddress: email });
        await signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
        flow.current = { email, kind: 'signUp' };
      }
      record(email);
    } catch (e) { throw toError(e); }
  }, [ready, clerk, signIn, signUp]);

  /** Renvoie le code (même flux) */
  const resend = useCallback(async () => {
    try {
      if (flow.current) checkLimit(flow.current.email);
      if (flow.current?.kind === 'signIn') {
        await signIn!.prepareFirstFactor({ strategy: 'email_code', emailAddressId: flow.current.emailAddressId });
      } else if (flow.current?.kind === 'signUp') {
        await signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
      } else throw new Error('Aucun code en cours');
      record(flow.current.email);
    } catch (e) { throw toError(e); }
  }, [signIn, signUp]);

  /** Vérifie le code et ouvre une session Clerk temporaire */
  const verify = useCallback(async (code: string) => {
    try {
      if (flow.current?.kind === 'signIn') {
        const r = await signIn!.attemptFirstFactor({ strategy: 'email_code', code });
        if (r.status !== 'complete') {
          console.log('Clerk signIn:', r.status);
          throw new Error(`Vérification incomplète (statut : ${r.status})`);
        }
        await setActiveSignIn!({ session: r.createdSessionId });
      } else if (flow.current?.kind === 'signUp') {
        let r = await signUp!.attemptEmailAddressVerification({ code });
        // Clerk exige d'autres champs : on les remplit (ce compte Clerk ne sert qu'à vérifier l'e-mail)
        if (r.status === 'missing_requirements' && r.missingFields.length) {
          const missing: string[] = r.missingFields;
          r = await signUp!.update({
            ...(missing.includes('password') && { password: `Mt!${random()}${random()}${random()}` }),
            ...(missing.includes('username') && { username: `u_${random()}` }),
            ...(missing.includes('first_name') && { firstName: 'Client' }),
            ...(missing.includes('last_name') && { lastName: 'MotoTN' }),
          });
        }
        if (r.status !== 'complete') {
          console.log('Clerk signUp:', r.status, r.missingFields, r.unverifiedFields);
          throw new Error(
            `Clerk bloque l'inscription. Champs manquants : ${r.missingFields.join(', ') || 'aucun'}` +
            ` | Non vérifiés : ${r.unverifiedFields.join(', ') || 'aucun'}`,
          );
        }
        await setActiveSignUp!({ session: r.createdSessionId });
      } else throw new Error('Demandez d’abord un code');
    } catch (e) { throw toError(e); }
  }, [signIn, signUp, setActiveSignIn, setActiveSignUp]);

  /** Jeton Clerk frais (valable ~60 s) à envoyer au serveur */
  const getToken = useCallback(async () => {
    const token = await clerk.session?.getToken();
    if (!token) throw new Error('Session de vérification expirée, recommencez');
    return token;
  }, [clerk]);

  /** Ferme la session Clerk : l'app utilise ensuite uniquement le JWT Moto TN */
  const finish = useCallback(async () => { await clerk.signOut().catch(() => {}); }, [clerk]);

  return { ready, send, resend, verify, getToken, finish };
}

/** Messages d'erreur Clerk en français */
function toError(e: unknown): Error {
  if (isClerkAPIResponseError(e)) {
    const code = e.errors[0]?.code;
    const fr: Record<string, string> = {
      form_code_incorrect: 'Code incorrect',
      verification_expired: 'Code expiré, demandez-en un nouveau',
      verification_failed: 'Trop de tentatives, demandez un nouveau code',
      too_many_requests: 'Trop de demandes, patientez un moment',
      form_identifier_exists: 'Cette adresse e-mail est déjà utilisée',
      form_param_format_invalid: 'Adresse e-mail invalide',
    };
    return new Error((code && fr[code]) || e.errors[0]?.longMessage || e.errors[0]?.message || 'Erreur de vérification');
  }
  return e instanceof Error ? e : new Error('Erreur de vérification');
}