import { Text, View } from 'react-native';

const TONES = {
  brand: ['bg-brand-soft', 'text-brand'],
  success: ['bg-success-soft', 'text-success'],
  warning: ['bg-warning-soft', 'text-warning'],
  muted: ['bg-surface', 'text-muted'],
};

export function Badge({ label, tone = 'muted' }: { label: string; tone?: keyof typeof TONES }) {
  const [box, text] = TONES[tone];
  return (
    <View className={`${box} self-start rounded-full px-3 py-1`}>
      <Text className={`${text} text-xs font-bold`}>{label}</Text>
    </View>
  );
}
