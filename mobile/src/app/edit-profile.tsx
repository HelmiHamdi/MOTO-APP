import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/services/api';
import { errorMessage } from '@/utils/format';

type FieldDef = {
  key: string; label: string; icon: keyof typeof Ionicons.glyphMap;
  keyboard?: 'phone-pad'; placeholder?: string;
};

const PHONE: FieldDef = { key: 'phone', label: 'Téléphone', icon: 'call-outline', keyboard: 'phone-pad', placeholder: '20 123 456' };
const DRIVER: FieldDef[] = [
  { key: 'motoModel', label: 'Modèle du véhicule', icon: 'car-sport-outline' },
  { key: 'plate', label: 'Immatriculation', icon: 'pricetag-outline' },
];

/** Numéro sans espaces ni +216 */
const cleanPhone = (s: string) => s.replace(/\s/g, '').replace(/^\+216/, '');

/** Retourne les erreurs de saisie, champ par champ */
function validate(v: Record<string, string>, driver: boolean) {
  const errors: Record<string, string> = {};
  const get = (k: string) => (v[k] ?? '').trim();
  const required = ['firstName', 'lastName', 'phone', ...(driver ? DRIVER.map((f) => f.key) : [])];
  required.forEach((k) => { if (!get(k)) errors[k] = 'Ce champ est obligatoire'; });
  if (get('phone') && !/^\d{8}$/.test(cleanPhone(get('phone')))) errors.phone = 'Le numéro doit contenir 8 chiffres';
  return errors;
}

export default function EditProfile() {
  const { session, setSession } = useAuth();
  const user = session?.user;
  const [values, setValues] = useState<Record<string, string>>({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: String(user?.phone ?? ''),
    motoModel: user?.driver?.motoModel ?? '',
    plate: user?.driver?.plate ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const driver = user.role === 'driver';

  const set = (k: string) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    setErrors((s) => ({ ...s, [k]: '' })); // l'erreur disparaît dès qu'on corrige
    setError('');
  };
  const field = (f: FieldDef) => (
    <Input key={f.key} label={f.label} icon={f.icon} keyboardType={f.keyboard}
      placeholder={f.placeholder} value={values[f.key] ?? ''} onChangeText={set(f.key)}
      error={errors[f.key] || undefined} />
  );

  const submit = async () => {
    setError('');
    const found = validate(values, driver);
    setErrors(found);
    if (Object.keys(found).length) return setError('Veuillez corriger les champs indiqués');
    setBusy(true);
    try {
      const res = await authApi.updateProfile({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: cleanPhone(values.phone),
        ...(driver && { motoModel: values.motoModel.trim(), plate: values.plate.trim() }),
      });
      setSuccess('Profil mis à jour avec succès !');
      await pause();
      await setSession(res);
      router.back();
    } catch (e) { setSuccess(''); setError(errorMessage(e)); setBusy(false); }
  };

  return (
    <AuthScreen title="Mon profil">
      <View className="mt-6 items-center gap-5">
        <View className="h-28 w-28 items-center justify-center rounded-full bg-brand-soft">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-white">
            <Ionicons name="create-outline" size={38} color={colors.brand} />
          </View>
        </View>
        <Text className="px-2 text-center text-base leading-6 text-muted">Modifiez vos informations</Text>
      </View>

      <View className="mt-4 gap-4">
        <View className="flex-row gap-3">
          <View className="flex-1">{field({ key: 'firstName', label: 'Prénom', icon: 'person-outline' })}</View>
          <View className="flex-1">{field({ key: 'lastName', label: 'Nom', icon: 'person-outline' })}</View>
        </View>
        {field(PHONE)}
        {driver && (
          <>
            <View className="mt-2 flex-row items-center gap-2">
              <View className="h-px flex-1 bg-line" />
              <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Infos chauffeur</Text>
              <View className="h-px flex-1 bg-line" />
            </View>
            {DRIVER.map(field)}
          </>
        )}

        <ErrorBox message={error} />
        <SuccessBox message={success} />
        <Button title="Enregistrer" onPress={submit} loading={busy} />
        <Pressable onPress={() => router.back()} disabled={busy} hitSlop={8} className="self-center p-2">
          <Text className="font-semibold text-brand">Annuler</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}