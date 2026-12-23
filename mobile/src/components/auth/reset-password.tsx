import { useState } from 'react';
import { router } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { useAuth } from '@/context/AuthContext';
import { useEmailOtp } from '@/hooks/useEmailOtp';
import { authApi } from '@/services/api';
import { errorMessage } from '@/utils/format';

export default function ResetPassword() {
  const { setSession } = useAuth();
  const otp = useEmailOtp();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const passwordError = (tried || password) && password.length < 6 ? '6 caractères minimum' : undefined;
  const confirmError = (tried || confirm) && (!confirm || confirm !== password) ? 'Les mots de passe ne correspondent pas' : undefined;

  const submit = async () => {
    setError('');
    setTried(true);
    if (password.length < 6) return setError('6 caractères minimum');
    if (password !== confirm) return setError('Les mots de passe ne correspondent pas');
    setBusy(true);
    try {
      // Jeton Clerk frais : prouve que le code e-mail a été validé à l'écran précédent
      const res = await authApi.resetPassword(await otp.getToken(), password);
      await otp.finish();
      setSuccess('Mot de passe réinitialisé avec succès !');
      await pause();
      await setSession(res);
    } catch (e) {
      const msg = errorMessage(e);
      setSuccess('');
      setError(msg);
      setBusy(false);
      if (/expir/i.test(msg)) setTimeout(() => router.replace('/forgot-password'), 1500);
    }
  };

  return (
    <AuthScreen icon="lock-open-outline" title="Nouveau mot de passe" subtitle="Choisissez un mot de passe que vous n'utilisez pas ailleurs.">
      <Input label="Nouveau mot de passe" icon="lock-closed-outline" secureTextEntry placeholder="6 caractères minimum"
        value={password} onChangeText={(v: string) => { setPassword(v); setError(''); }} autoFocus error={passwordError} />
      <PasswordStrength value={password} />
      <Input label="Confirmer le mot de passe" icon="lock-closed-outline" secureTextEntry placeholder="Retapez le mot de passe"
        value={confirm} onChangeText={(v: string) => { setConfirm(v); setError(''); }} error={confirmError} />
      <ErrorBox message={error} />
      <SuccessBox message={success} />
      <Button title="Réinitialiser et me connecter" onPress={submit} loading={busy} />
    </AuthScreen>
  );
}