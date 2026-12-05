import { useCallback, useRef } from 'react';
import { isClerkAPIResponseError, useClerk, useSignIn, useSignUp } from '@clerk/clerk-expo';
// Si vous utilisez le nouveau paquet @clerk/expo (v3), remplacez la ligne ci-dessus par :
// import { isClerkAPIResponseError, useClerk, useSignIn, useSignUp } from '@clerk/expo/legacy';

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
  const flow = useRef<{ kind: 'signIn'; emailAddressId: string } | { kind: 'signUp' } | null>(null);

  const ready = signInLoaded && signUpLoaded && !!signIn && !!signUp;

  /** Envoie le code à l'adresse e-mail */
  const send = useCallback(async (email: string) => {
    if (!ready) throw new Error('Chargement en cours, réessayez');
    if (clerk.session) await clerk.signOut(); // repart d'un état propre
    try {
      const { supportedFirstFactors } = await signIn!.create({ identifier: email });
      const factor = supportedFirstFactors?.find((f) => f.strategy === 'email_code') as { emailAddressId: string } | undefined;
      if (!factor) throw new Error("La connexion par code e-mail n'est pas activée dans Clerk");
      await signIn!.prepareFirstFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId });
      flow.current = { kind: 'signIn', emailAddressId: factor.emailAddressId };
    } catch (e) {
      if (isClerkAPIResponseError(e) && e.errors[0]?.code === 'form_identifier_not_found') {
        await signUp!.create({ emailAddress: email });
        await signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
        flow.current = { kind: 'signUp' };
      } else throw toError(e);
    }
  }, [ready, clerk, signIn, signUp]);

  /** Renvoie le code (même flux) */
  const resend = useCallback(async () => {
    try {
      if (flow.current?.kind === 'signIn') {
        await signIn!.prepareFirstFactor({ strategy: 'email_code', emailAddressId: flow.current.emailAddressId });
      } else if (flow.current?.kind === 'signUp') {
        await signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
      } else throw new Error('Aucun code en cours');
    } catch (e) { throw toError(e); }
  }, [signIn, signUp]);

  /** Vérifie le code et ouvre une session Clerk temporaire */
  const verify = useCallback(async (code: string) => {
    try {
      if (flow.current?.kind === 'signIn') {
        const r = await signIn!.attemptFirstFactor({ strategy: 'email_code', code });
        if (r.status !== 'complete') throw new Error('Vérification incomplète');
        await setActiveSignIn!({ session: r.createdSessionId });
      } else if (flow.current?.kind === 'signUp') {
        const r = await signUp!.attemptEmailAddressVerification({ code });
        if (r.status !== 'complete') {
          throw new Error('Configuration Clerk : désactivez le mot de passe et les champs obligatoires (seul l’e-mail doit être requis)');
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