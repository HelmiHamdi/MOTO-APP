import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { STATUS } from '@/constants/status';
import { rideApi } from '@/services/api';
import { date, errorMessage, km, money } from '@/utils/format';
import { Route } from './Route';
import type { Ride } from '@/types';

export function RideHistory({ viewer }: { viewer: 'client' | 'driver' }) {
  const insets = useSafeAreaInsets();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { setRides(await rideApi.history()); setError(''); } catch (e) { setError(errorMessage(e)); }
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <FlatList
      className="flex-1 bg-surface"
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 12 }}
      data={rides}
      keyExtractor={(r) => r._id}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={<Text className="text-3xl font-extrabold text-ink">Historique</Text>}
      ListEmptyComponent={loading ? undefined : (
        <View className="items-center py-20">
          <Ionicons name="time-outline" size={48} color="#94A3B8" />
          <Text className="mt-3 text-muted">{error || 'Aucune course pour le moment'}</Text>
        </View>
      )}
      renderItem={({ item }) => {
        const other = viewer === 'client' ? item.driver : item.client;
        return (
          <View className="gap-3 rounded-3xl border border-line bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted">{date(item.createdAt)}</Text>
              <Text className="text-lg font-extrabold text-ink">{money(item.priceMillimes)}</Text>
            </View>
            <Route pickup={item.pickup} dropoff={item.dropoff} />
            <View className="flex-row items-center justify-between">
              <Badge {...STATUS[item.status]} />
              <Text className="ml-2 flex-1 text-right text-sm text-muted" numberOfLines={1}>
                {km(item.distanceKm)}{other ? ` · ${other.name}` : ''}
              </Text>
            </View>
          </View>
        );
      }}
    />
  );
}
