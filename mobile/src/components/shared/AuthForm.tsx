import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox } from '@/components/auth/AuthScreen';
import { VehicleTypePicker, type VehicleType } from '@/components/auth/VehicleTypePicker';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/services/api';
import { errorMessage } from '@/utils/format';

type FieldDef = {
  key: string; label: string; icon: keyof typeof Ionicons.glyphMap;
  keyboard?: 'phone-pad' | 'number-pad' | 'email-address'; secure?: boolean; placeholder?: string;
};

const EMAIL: FieldDef = { key: 'email', label: 'Adresse e-mail', icon: 'mail-outline', keyboard: 'email-address', placeholder: 'exemple@gmail.com' };
const PHONE: FieldDef = { key: 'phone', label: 'Téléphone', icon: 'call-outline', keyboard: 'phone-pad', placeholder: '20 123 456' };
const PASSWORD: FieldDef = { key: 'password', label: 'Mot de passe', icon: 'lock-closed-outline', secure: true, placeholder: '6 caractères minimum' };
const CONFIRM: FieldDef = { key: 'confirm', label: 'Confirmer le mot de passe', icon: 'lock-closed-outline', secure: true, placeholder: 'Retapez le mot de passe' };
const IDENTIFIER: FieldDef = { key: 'identifier', label: 'E-mail ou téléphone', icon: 'person-outline', keyboard: 'email-address', placeholder: 'exemple@gmail.com' };
const DRIVER: FieldDef[] = [
  { key: 'cin', label: 'CIN (8 chiffres)', icon: 'card-outline', keyboard: 'number-pad' },
  { key: 'license', label: 'Numéro de permis', icon: 'document-text-outline' },
  { key: 'motoModel', label: 'Modèle du véhicule', icon: 'car-sport-outline' },
  { key: 'plate', label: 'Immatriculation', icon: 'pricetag-outline' },
];

export function AuthForm({ mode, role = 'client' }: { mode: 'login' | 'register'; role?: 'client' | 'driver' }) {
  const { setSession } = useAuth();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [vehicleType, setVehicleType] = useState<VehicleType>('moto');
  const register = mode === 'register';

  const set = (k: string) => (v: string) => setValues((s) => ({ ...s, [k]: v }));
  const field = (f: FieldDef) => (
    <Input key={f.key} label={f.label} icon={f.icon} keyboardType={f.keyboard} secureTextEntry={f.secure}
      placeholder={f.placeholder} value={values[f.key] ?? ''} onChangeText={set(f.key)} />
  );

  const submit = async () => {
    setError('');
    if (register && values.password !== values.confirm) return setError('Les mots de passe ne correspondent pas');
    setBusy(true);
    try {
      const { confirm, ...body } = values;
      const res = register
        ? await authApi.register({ ...body, role, ...(role === 'driver' && { vehicleType }) })
        : await authApi.login({ identifier: values.identifier ?? '', password: values.password ?? '' });
      if ('needsVerification' in res) {
        router.push({ pathname: '/verify-otp', params: { email: res.email } });
        setBusy(false);
      } else {
        await setSession(res); // la navigation vers l'accueil est gérée par le layout
      }
    } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };

  return (
    <AuthScreen
      title={register ? 'Créer un compte' : 'Bon retour !'}
      subtitle={register ? (role === 'driver' ? 'Inscription chauffeur' : 'Inscription client') : 'Connectez-vous avec votre e-mail ou votre numéro'}
    >
      {register ? (
        <>
          <View className="flex-row gap-3">
            <View className="flex-1">{field({ key: 'firstName', label: 'Prénom', icon: 'person-outline' })}</View>
            <View className="flex-1">{field({ key: 'lastName', label: 'Nom', icon: 'person-outline' })}</View>
          </View>
          {field(EMAIL)}
          {field(PHONE)}
          {field(PASSWORD)}
          {field(CONFIRM)}
          {role === 'driver' && (
            <>
              <View className="mt-2 flex-row items-center gap-2">
                <View className="h-px flex-1 bg-line" />
                <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Infos chauffeur</Text>
                <View className="h-px flex-1 bg-line" />
              </View>
              <VehicleTypePicker label="Type de véhicule" value={vehicleType} onChange={setVehicleType} />
              {DRIVER.map(field)}
            </>
          )}
        </>
      ) : (
        <>
          {field(IDENTIFIER)}
          {field(PASSWORD)}
          <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8} className="-mt-1 self-end">
            <Text className="font-semibold text-brand">Mot de passe oublié ?</Text>
          </Pressable>
        </>
      )}

      <ErrorBox message={error} />
      <Button title={register ? 'Créer mon compte' : 'Se connecter'} onPress={submit} loading={busy} />

      {register && (
        <Text className="text-center text-xs text-muted">
          Un code de vérification sera envoyé à votre adresse e-mail.
        </Text>
      )}
    </AuthScreen>
  );
}