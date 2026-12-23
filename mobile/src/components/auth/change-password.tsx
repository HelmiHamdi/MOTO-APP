import { useState } from 'react';
import { router } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/services/api';
import { errorMessage } from '@/utils/format';

export default function ChangePassword() {
  const { setSession } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (setter: (v: string) => void) => (v: string) => { setter(v); setError(''); };

  const submit = async () => {
    setError('');
    if (next.length < 6) return setError('Nouveau mot de passe : 6 caractères minimum');
    if (next !== confirm) return setError('Les mots de passe ne correspondent pas');
    setBusy(true);
    try {
      await setSession(await authApi.changePassword(current, next));
      setSuccess('Votre mot de passe a bien été mis à jour !');
      await pause(1500);
      router.back();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <AuthScreen icon="lock-closed-outline" title="Modifier le mot de passe" subtitle="Pour votre sécurité, saisissez d'abord votre mot de passe actuel.">
      <Input label="Mot de passe actuel" icon="lock-closed-outline" secureTextEntry value={current} onChangeText={onChange(setCurrent)} />
      <Input label="Nouveau mot de passe" icon="key-outline" secureTextEntry placeholder="6 caractères minimum"
        value={next} onChangeText={onChange(setNext)}
        error={next && next.length < 6 ? '6 caractères minimum' : undefined} />
      <PasswordStrength value={next} />
      <Input label="Confirmer le nouveau mot de passe" icon="key-outline" secureTextEntry value={confirm} onChangeText={onChange(setConfirm)}
        error={confirm && confirm !== next ? 'Les mots de passe ne correspondent pas' : undefined} />
      <ErrorBox message={error} />
      <SuccessBox message={success} />
      <Button title="Enregistrer" onPress={submit} loading={busy} disabled={!current || !next || !confirm} />
    </AuthScreen>
  );
}