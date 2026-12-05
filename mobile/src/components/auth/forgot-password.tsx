import { useState } from 'react';
import { router } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox } from '@/components/auth/AuthScreen';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) return setError('Adresse e-mail invalide');
    setError('');
    // Le code est envoyé par Clerk à l'ouverture de l'écran de vérification
    router.push({ pathname: '/verify-otp', params: { email: e, purpose: 'reset' } });
  };

  return (
    <AuthScreen
      icon="key-outline"
      title="Mot de passe oublié ?"
      subtitle="Saisissez l'adresse e-mail de votre compte. Nous vous enverrons un code pour le réinitialiser."
    >
      <Input label="Adresse e-mail" icon="mail-outline" keyboardType="email-address" placeholder="exemple@gmail.com"
        value={email} onChangeText={setEmail} autoFocus onSubmitEditing={submit} />
      <ErrorBox message={error} />
      <Button title="Envoyer le code" onPress={submit} disabled={!email.includes('@')} />
    </AuthScreen>
  );
}