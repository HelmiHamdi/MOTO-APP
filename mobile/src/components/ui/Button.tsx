import { ActivityIndicator, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

const VARIANTS = {
  primary: { box: 'bg-brand', text: 'text-white', icon: '#fff' },
  dark: { box: 'bg-ink', text: 'text-white', icon: '#fff' },
  success: { box: 'bg-success', text: 'text-white', icon: '#fff' },
  soft: { box: 'bg-surface border border-line', text: 'text-ink', icon: colors.ink },
  danger: { box: 'bg-brand-soft', text: 'text-brand', icon: colors.brand },
};

interface Props {
  title: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
}

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled }: Props) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={loading || disabled}
      className={`${v.box} h-14 rounded-2xl flex-row items-center justify-center px-4 active:opacity-80 ${disabled ? 'opacity-40' : ''}`}
    >
      {loading ? <ActivityIndicator color={v.icon} /> : (
        <>
          {icon && <Ionicons name={icon} size={20} color={v.icon} style={{ marginRight: 8 }} />}
          <Text className={`${v.text} text-base font-bold`}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}
