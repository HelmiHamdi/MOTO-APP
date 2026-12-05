import { Text, View } from 'react-native';
import type { Place } from '@/types';

// Affichage départ → arrivée
export function Route({ pickup, dropoff }: { pickup: Place; dropoff: Place }) {
  return (
    <View className="flex-row">
      <View className="mr-3 items-center py-1.5">
        <View className="h-3 w-3 rounded-full bg-success" />
        <View className="my-1 w-0.5 flex-1 bg-line" />
        <View className="h-3 w-3 bg-brand" />
      </View>
      <View className="flex-1 gap-3">
        <Text className="text-base text-ink" numberOfLines={1}>{pickup.address}</Text>
        <Text className="text-base text-ink" numberOfLines={1}>{dropoff.address}</Text>
      </View>
    </View>
  );
}
