import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

interface Props extends TextInputProps { label?: string; icon: keyof typeof Ionicons.glyphMap }

export function Input({ label, icon, ...props }: Props) {
  return (
    <View className="gap-1.5">
      {label && <Text className="text-sm font-semibold text-ink">{label}</Text>}
      <View className="h-14 flex-row items-center rounded-2xl border border-line bg-surface px-4">
        <Ionicons name={icon} size={20} color={colors.muted} />
        <TextInput className="ml-3 flex-1 text-base text-ink" placeholderTextColor="#94A3B8" {...props} />
      </View>
    </View>
  );
}
