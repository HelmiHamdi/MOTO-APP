import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { callPhone } from '@/utils/links';

export function PersonCard({ name, phone, detail }: { name: string; phone: string; detail: string }) {
  return (
    <View className="flex-row items-center rounded-2xl bg-surface p-3">
      <Avatar name={name} />
      <View className="ml-3 flex-1">
        <Text className="text-base font-bold text-ink">{name}</Text>
        <Text className="text-sm text-muted">{detail}</Text>
      </View>
      <Pressable accessibilityLabel={`Appeler ${name}`} onPress={() => callPhone(phone)} className="h-12 w-12 items-center justify-center rounded-full bg-success active:opacity-80">
        <Ionicons name="call" size={20} color="#fff" />
      </Pressable>
    </View>
  );
}
