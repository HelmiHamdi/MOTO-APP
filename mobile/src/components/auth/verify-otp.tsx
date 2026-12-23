import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { OtpInput } from '@/components/ui/OtpInput';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { useAuth } from '@/context/AuthContext';
import { resendsLeft, useEmailOtp } from '@/hooks/useEmailOtp';
import { authApi } from '@/services/api';
import { colors } from '@/constants/colors';
import { errorMessage } from '@/utils/format';

/**
 * Écran OTP (code envoyé par Clerk), réutilisé pour :
 *  - purpose=verify (défaut) : vérification après inscription → connecte l'utilisateur
 *  - purpose=reset : mot de passe oublié → écran « nouveau mot de passe »
 */
export default function VerifyOtp() {
  const { email = '', purpose = 'verify' } = useLocalSearchParams<{ email: string; purpose?: 'verify' | 'reset' }>();
  const { setSession } = useAuth();
  const otp = useEmailOtp();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(true);
  const [timer, setTimer] = useState(60);
  const sent = useRef(false);
  const left = resendsLeft(email);

  // Envoi du code à l'ouverture de l'écran (une seule fois, quand Clerk est prêt)
  useEffect(() => {
    if (!otp.ready || sent.current) return;
    sent.current = true;
    otp.send(email)
      .then(() => setInfo('Code envoyé à votre adresse e-mail'))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setSending(false));
  }, [otp.ready, email]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const submit = async (value = code) => {
    if (value.length < 6 || busy) return;
    setBusy(true); setError(''); setInfo('');
    try {
      await otp.verify(value);
      if (purpose === 'reset') {
        setInfo('Code correct !');
        await pause();
        // La session Clerk reste ouverte jusqu'à l'enregistrement du nouveau mot de passe
        router.replace({ pathname: '/reset-password', params: { email } });
      } else {
        const res = await authApi.verifyEmail(await otp.getToken());
        await otp.finish();
        setInfo('Compte vérifié avec succès !');
        await pause();
        await setSession(res);
      }
    } catch (e) { setInfo(''); setError(errorMessage(e)); setCode(''); }
    setBusy(false);
  };

  const resend = async () => {
    setError(''); setInfo('');
    try { await otp.resend(); setTimer(60); setInfo('Nouveau code envoyé !'); }
    catch (e) { setError(errorMessage(e)); }
  };

  return (
    <AuthScreen
      icon="shield-checkmark-outline"
      title="Vérification"
      subtitle={<>Entrez le code à 6 chiffres envoyé à{'\n'}<Text className="font-semibold text-ink">{email}</Text></>}
    >
      {sending ? (
        <View className="flex-row items-center justify-center gap-2 py-6">
          <ActivityIndicator color={colors.brand} />
          <Text className="text-muted">Envoi du code…</Text>
        </View>
      ) : (
        <View className="mt-2">
          <OtpInput value={code} error={!!error} onChange={(v) => { setCode(v); setError(''); if (v) setInfo(''); if (v.length === 6) submit(v); }} />
        </View>
      )}
      <ErrorBox message={error} />
      <SuccessBox message={info} />

      <Button title="Vérifier" onPress={() => submit()} loading={busy} disabled={sending || code.length < 6} />

      <View className="flex-row items-center justify-center gap-1">
        <Text className="text-muted">Vous n'avez rien reçu ?</Text>
        {!sending && left === 0 ? (
          <Text className="font-semibold text-muted">Limite d'envois atteinte</Text>
        ) : timer > 0 ? (
          <Text className="font-semibold text-muted">Renvoyer dans {timer}s</Text>
        ) : (
          <Pressable onPress={resend} hitSlop={8}><Text className="font-semibold text-brand">Renvoyer le code ({left})</Text></Pressable>
        )}
      </View>
      <Text className="text-center text-xs text-muted">Pensez à vérifier vos spams.</Text>
    </AuthScreen>
  );
}