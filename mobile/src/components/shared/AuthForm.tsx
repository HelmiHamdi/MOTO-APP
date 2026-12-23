import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox, SuccessBox, pause } from '@/components/auth/AuthScreen';
import { VehicleTypePicker, type VehicleType } from '@/components/auth/VehicleTypePicker';
import { colors } from '@/constants/colors';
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(\+216)?\d{8}$/; // numéro tunisien : 8 chiffres, +216 facultatif

/** Retourne les erreurs de saisie, champ par champ */
function validate(v: Record<string, string>, register: boolean, driver: boolean) {
  const errors: Record<string, string> = {};
  const get = (k: string) => (v[k] ?? '').trim();
  const isPhone = (s: string) => PHONE_RE.test(s.replace(/\s/g, ''));
  const required = register
    ? ['firstName', 'lastName', 'email', 'phone', 'password', 'confirm', ...(driver ? DRIVER.map((f) => f.key) : [])]
    : ['identifier', 'password'];
  required.forEach((k) => { if (!get(k)) errors[k] = 'Ce champ est obligatoire'; });

  if (!register) {
    const id = get('identifier');
    if (id && !EMAIL_RE.test(id) && !isPhone(id)) errors.identifier = 'E-mail ou téléphone invalide';
    return errors;
  }
  if (get('email') && !EMAIL_RE.test(get('email'))) errors.email = 'Adresse e-mail invalide';
  if (get('phone') && !isPhone(get('phone'))) errors.phone = 'Le numéro doit contenir 8 chiffres';
  if (v.password && v.password.length < 6) errors.password = '6 caractères minimum';
  if (v.confirm && v.confirm !== v.password) errors.confirm = 'Les mots de passe ne correspondent pas';
  if (driver && get('cin') && !/^\d{8}$/.test(get('cin'))) errors.cin = 'La CIN doit contenir 8 chiffres';
  return errors;
}

export function AuthForm({ mode, role = 'client' }: { mode: 'login' | 'register'; role?: 'client' | 'driver' }) {
  const { setSession } = useAuth();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [vehicleType, setVehicleType] = useState<VehicleType>('moto');
  const register = mode === 'register';

  const set = (k: string) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    setErrors((s) => ({ ...s, [k]: '' })); // l'erreur disparaît dès qu'on corrige
    setError('');
  };
  const field = (f: FieldDef) => (
    <Input key={f.key} label={f.label} icon={f.icon} keyboardType={f.keyboard} secureTextEntry={f.secure}
      placeholder={f.placeholder} value={values[f.key] ?? ''} onChangeText={set(f.key)}
      error={errors[f.key] || undefined} />
  );

  const submit = async () => {
    setError('');
    const found = validate(values, register, role === 'driver');
    setErrors(found);
    if (Object.keys(found).length) return setError('Veuillez corriger les champs indiqués');
    setBusy(true);
    try {
      const { confirm, ...body } = values;
      const res = register
        ? await authApi.register({ ...body, role, ...(role === 'driver' && { vehicleType }) })
        : await authApi.login({ identifier: values.identifier ?? '', password: values.password ?? '' });
      if ('needsVerification' in res) {
        setSuccess('Vérifiez votre adresse e-mail pour continuer');
        await pause();
        router.push({ pathname: '/verify-otp', params: { email: res.email } });
        setSuccess('');
        setBusy(false);
      } else {
        setSuccess(register ? 'Compte créé avec succès !' : 'Connexion réussie !');
        await pause();
        await setSession(res); // la navigation vers l'accueil est gérée par le layout
      }
    } catch (e) { setSuccess(''); setError(errorMessage(e)); setBusy(false); }
  };

  return (
    <AuthScreen
      title={register ? 'Créer un compte' : 'Bon retour !'}
    >
      {/* Illustration entre le titre et le texte, comme sur « Mot de passe oublié » */}
      <View className="mt-6 items-center gap-5">
        <View className="h-28 w-28 items-center justify-center rounded-full bg-brand-soft">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-white">
            <Ionicons name={!register ? 'person-outline' : role === 'driver' ? 'car-sport-outline' : 'person-add-outline'}
              size={38} color={colors.brand} />
          </View>
        </View>
        <Text className="px-2 text-center text-base leading-6 text-muted">
          {!register ? 'Connectez-vous avec votre e-mail ou votre numéro' : role === 'driver' ? 'Inscription chauffeur' : 'Inscription client'}
        </Text>
      </View>

      <View className="mt-4 gap-4">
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
            {field({ ...PASSWORD, placeholder: 'Votre mot de passe' })}
            <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8} className="-mt-1 self-end">
              <Text className="font-semibold text-brand">Mot de passe oublié ?</Text>
            </Pressable>
          </>
        )}

        <ErrorBox message={error} />
        <SuccessBox message={success} />
        <Button title={register ? 'Créer mon compte' : 'Se connecter'} onPress={submit} loading={busy} />

        {register && (
          <Text className="text-center text-xs text-muted">
            Un code de vérification sera envoyé à votre adresse e-mail.
          </Text>
        )}
      </View>
    </AuthScreen>
  );
}