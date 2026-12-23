import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { colors } from '@/constants/colors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async () => {
    if (success) return; // évite un double envoi
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) return setError('Adresse e-mail invalide');
    setError('');
    setSuccess('Adresse valide, envoi du code…');
    await pause();
    // Le code est envoyé par Clerk à l'ouverture de l'écran de vérification
    router.push({ pathname: '/verify-otp', params: { email: e, purpose: 'reset' } });
    setSuccess('');
  };

  return (
    <AuthScreen title="Mot de passe oublié ?">
      {/* Illustration et explication, centrées */}
      <View className="mt-6 items-center gap-5">
        <View className="h-28 w-28 items-center justify-center rounded-full bg-brand-soft">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-white">
            <Ionicons name="key-outline" size={38} color={colors.brand} />
          </View>
        </View>
        <Text className="px-2 text-center text-base leading-6 text-muted">
          Saisissez l'adresse e-mail de votre compte. Nous vous enverrons un code pour le réinitialiser.
        </Text>
      </View>

      {/* Formulaire */}
      <View className="mt-4 gap-4">
        <Input label="Adresse e-mail" icon="mail-outline" keyboardType="email-address" autoCapitalize="none"
          placeholder="exemple@gmail.com" value={email} autoFocus onSubmitEditing={submit}
          onChangeText={(v: string) => { setEmail(v); setError(''); }} />
        <ErrorBox message={error} />
        <SuccessBox message={success} />
        <Button title="Envoyer le code" onPress={submit} loading={!!success} disabled={!email.trim()} />
      </View>

      <Pressable onPress={() => router.back()} hitSlop={8} className="flex-row items-center justify-center gap-2 py-2">
        <Ionicons name="arrow-back" size={16} color={colors.brand} />
        <Text className="font-semibold text-brand">Retour à la connexion</Text>
      </Pressable>
    </AuthScreen>
  );
}