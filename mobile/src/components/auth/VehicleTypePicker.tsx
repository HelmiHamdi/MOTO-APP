import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

export type VehicleType = 'moto' | 'car';

const OPTIONS: { key: VehicleType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'moto', label: 'Moto', icon: 'bicycle' },
  { key: 'car', label: 'Voiture', icon: 'car' },
];

/** Choix Moto / Voiture (inscription chauffeur, réservation client) */
export function VehicleTypePicker({ value, onChange, label }: { value: VehicleType; onChange: (v: VehicleType) => void; label?: string }) {
  return (
    <View className="gap-2">
      {!!label && <Text className="text-sm font-semibold text-ink">{label}</Text>}
      <View className="flex-row gap-3">
        {OPTIONS.map((o) => {
          const on = value === o.key;
          return (
            <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="button" accessibilityState={{ selected: on }}
              className={`h-20 flex-1 items-center justify-center gap-1 rounded-2xl border-2 ${on ? 'border-brand bg-brand-soft' : 'border-line bg-surface'}`}>
              <Ionicons name={o.icon} size={26} color={on ? colors.brand : colors.muted} />
              <Text className={`font-bold ${on ? 'text-brand' : 'text-ink'}`}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}