import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

export function Stat({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-surface px-2 py-3">
      <Ionicons name={icon} size={20} color={colors.brand} />
      <Text className="mt-1 text-base font-bold text-ink" numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text className="text-xs text-muted">{label}</Text>
    </View>
  );
}
