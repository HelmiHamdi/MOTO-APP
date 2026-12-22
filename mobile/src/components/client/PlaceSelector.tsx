import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VehicleTypePicker, type VehicleType } from '@/components/auth/VehicleTypePicker';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors } from '@/constants/colors';
import type { Field } from '@/hooks/useClientRide';
import type { Place } from '@/types';

interface Props {
  places: Record<Field, Place | null>;
  selecting: Field;
  vehicleType: VehicleType;
  onVehicleType: (type: VehicleType) => void;
  onSelectField: (f: Field) => void;
  onSearch: (text: string) => void;
  onSubmit: () => void;
  busy: boolean;
}

const FIELDS: { key: Field; label: string; dot: string }[] = [
  { key: 'pickup', label: 'Départ', dot: 'bg-success' },
  { key: 'dropoff', label: 'Arrivée', dot: 'bg-brand' },
];

export function PlaceSelector({ places, selecting, vehicleType, onVehicleType, onSelectField, onSearch, onSubmit, busy }: Props) {
  const [text, setText] = useState('');
  const search = () => { if (text.trim()) { onSearch(text.trim()); setText(''); } };

  return (
    <>
      <Text className="text-xl font-extrabold text-ink">Où allez-vous ?</Text>
      <View className="gap-2">
        {FIELDS.map(({ key, label, dot }) => (
          <Pressable key={key} onPress={() => onSelectField(key)} className={`flex-row items-center rounded-2xl border-2 px-4 py-2.5 ${selecting === key ? 'border-ink bg-white' : 'border-surface bg-surface'}`}>
            <View className={`h-3 w-3 rounded-full ${dot}`} />
            <View className="ml-3 flex-1">
              <Text className="text-xs font-semibold text-muted">{label}</Text>
              <Text className="text-base text-ink" numberOfLines={1}>{places[key]?.address ?? 'Touchez la carte'}</Text>
            </View>
            {selecting === key && <Ionicons name="locate" size={20} color={colors.ink} />}
          </Pressable>
        ))}
      </View>
      <Input icon="search" placeholder="Chercher une adresse en Tunisie" value={text} onChangeText={setText} returnKeyType="search" onSubmitEditing={search} />
      <VehicleTypePicker label="Véhicule" value={vehicleType} onChange={onVehicleType} />
      <Button title="Voir le tarif" icon="pricetag" onPress={onSubmit} loading={busy} disabled={!places.pickup || !places.dropoff} />
    </>
  );
}