import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthScreen, ErrorBox } from '@/components/auth/AuthScreen';
import { VehicleTypePicker, type VehicleType } from '@/components/auth/VehicleTypePicker';
import { useAuth } from '@/context/AuthContext';
import { driverApi, type DriverVehicle } from '@/services/api';
import { uploadDriverDocs, type Picked } from '@/services/upload';
import { colors } from '@/constants/colors';
import { errorMessage } from '@/utils/format';

const DOCS = [
  { key: 'cin', label: 'CIN (recto)', required: true },
  { key: 'license', label: 'Permis de conduire', required: true },
  { key: 'registration', label: 'Carte grise du véhicule', required: true },
  { key: 'insurance', label: 'Assurance (facultatif)', required: false },
] as const;

export default function DriverDocuments() {
  const { refresh } = useAuth();
  const [vehicle, setVehicle] = useState<DriverVehicle | null>(null);
  const [type, setType] = useState<VehicleType>('moto');
  const [f, setF] = useState({ model: '', plate: '', color: '', year: '' });
  const [picked, setPicked] = useState<Partial<Record<(typeof DOCS)[number]['key'], Picked>>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    driverApi.vehicle().then((v) => {
      setVehicle(v); setType(v.vehicleType);
      setF({ model: v.model ?? '', plate: v.plate ?? '', color: v.color ?? '', year: v.year ? String(v.year) : '' });
    }).catch((e) => setError(errorMessage(e)));
  }, []);

  const pick = async (key: (typeof DOCS)[number]['key']) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setError('Autorisez l’accès aux photos pour ajouter un document');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (r.canceled) return;
    const a = r.assets[0];
    setPicked((p) => ({ ...p, [key]: { uri: a.uri, name: `${key}.jpg`, type: a.mimeType ?? 'image/jpeg' } }));
    setError('');
  };

  const submit = async () => {
    const missing = DOCS.filter((d) => d.required && !picked[d.key] && !vehicle?.docs[d.key]);
    if (missing.length) return setError(`Document manquant : ${missing[0].label}`);
    if (!f.model.trim() || !f.plate.trim()) return setError('Modèle et immatriculation obligatoires');
    setBusy(true); setError('');
    try {
      await uploadDriverDocs({ vehicleType: type, model: f.model.trim(), plate: f.plate.trim(), color: f.color.trim(), year: f.year.trim(), ...picked });
      await refresh();
      router.back();
    } catch (e) { setError(errorMessage(e)); }
    setBusy(false);
  };

  return (
    <AuthScreen icon="document-text-outline" title="Documents et véhicule" subtitle="Après envoi, l’administrateur valide votre compte. Vous pourrez ensuite passer « Disponible ».">
      <VehicleTypePicker label="Type de véhicule" value={type} onChange={setType} />
      <Input label="Modèle" icon="car-sport-outline" value={f.model} onChangeText={(v) => setF((s) => ({ ...s, model: v }))} />
      <Input label="Immatriculation" icon="pricetag-outline" value={f.plate} onChangeText={(v) => setF((s) => ({ ...s, plate: v }))} />
      <View className="flex-row gap-3">
        <View className="flex-1"><Input label="Couleur" icon="color-palette-outline" value={f.color} onChangeText={(v) => setF((s) => ({ ...s, color: v }))} /></View>
        <View className="flex-1"><Input label="Année" icon="calendar-outline" keyboardType="number-pad" value={f.year} onChangeText={(v) => setF((s) => ({ ...s, year: v }))} /></View>
      </View>

      <Text className="mt-2 text-sm font-semibold text-ink">Documents</Text>
      {DOCS.map((d) => {
        const done = !!picked[d.key] || !!vehicle?.docs[d.key];
        return (
          <Pressable key={d.key} onPress={() => pick(d.key)} className="h-14 flex-row items-center rounded-2xl border border-line bg-surface px-4 active:opacity-70">
            <Ionicons name={done ? 'checkmark-circle' : 'cloud-upload-outline'} size={22} color={done ? '#059669' : colors.muted} />
            <Text className="ml-3 flex-1 font-medium text-ink">{d.label}</Text>
            <Text className={`text-xs font-semibold ${done ? 'text-emerald-600' : 'text-muted'}`}>
              {picked[d.key] ? 'Prêt à envoyer' : done ? 'Envoyé · modifier' : 'Ajouter'}
            </Text>
          </Pressable>
        );
      })}

      <ErrorBox message={error} />
      <Button title="Envoyer pour validation" onPress={submit} loading={busy} />
    </AuthScreen>
  );
}