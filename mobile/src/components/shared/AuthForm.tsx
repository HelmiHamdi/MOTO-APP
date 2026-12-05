import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/utils/format';

type FieldDef = { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; keyboard?: 'phone-pad' | 'number-pad'; secure?: boolean };

const PHONE: FieldDef = { key: 'phone', label: 'Téléphone', icon: 'call-outline', keyboard: 'phone-pad' };
const PASSWORD: FieldDef = { key: 'password', label: 'Mot de passe (6 caractères min.)', icon: 'lock-closed-outline', secure: true };
const NAME: FieldDef = { key: 'name', label: 'Nom et prénom', icon: 'person-outline' };
const DRIVER: FieldDef[] = [
  { key: 'cin', label: 'CIN (8 chiffres)', icon: 'card-outline', keyboard: 'number-pad' },
  { key: 'license', label: 'Numéro de permis', icon: 'document-text-outline' },
  { key: 'motoModel', label: 'Modèle de la moto', icon: 'bicycle-outline' },
  { key: 'plate', label: 'Immatriculation', icon: 'pricetag-outline' },
];

export function AuthForm({ mode, role = 'client' }: { mode: 'login' | 'register'; role?: 'client' | 'driver' }) {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  const fields = register ? [NAME, PHONE, PASSWORD, ...(role === 'driver' ? DRIVER : [])] : [PHONE, PASSWORD];

  const submit = async () => {
    setBusy(true);
    setError('');
    try { await signIn(mode, register ? { ...values, role } : values); }
    catch (e) { setError(errorMessage(e)); setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-white">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <Pressable accessibilityLabel="Retour" onPress={() => router.back()} className="h-11 w-11 items-center justify-center rounded-full bg-surface">
          <Ionicons name="arrow-back" size={22} color={colors.ink} />
        </Pressable>
        <View>
          <Text className="text-3xl font-extrabold text-ink">{register ? 'Créer un compte' : 'Bon retour !'}</Text>
          <Text className="mt-1 text-muted">{register ? (role === 'driver' ? 'Inscription chauffeur moto' : 'Inscription client') : 'Connectez-vous avec votre numéro'}</Text>
        </View>
        {fields.map((f) => (
          <Input key={f.key} label={f.label} icon={f.icon} keyboardType={f.keyboard} secureTextEntry={f.secure}
            value={values[f.key] ?? ''} onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
        ))}
        {!!error && <Text className="rounded-xl bg-brand-soft p-3 text-brand">{error}</Text>}
        <Button title={register ? 'Créer mon compte' : 'Se connecter'} onPress={submit} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
