import { Text, View } from 'react-native';
import { initials } from '@/utils/format';

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  return (
    <View className={`${large ? 'h-20 w-20' : 'h-12 w-12'} items-center justify-center rounded-full bg-ink`}>
      <Text className={`${large ? 'text-2xl' : 'text-base'} font-bold text-white`}>{initials(name)}</Text>
    </View>
  );
}
