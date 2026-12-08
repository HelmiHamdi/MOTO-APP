import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { driverApi, type DriverEarnings } from '@/services/api';
import { colors } from '@/constants/colors';
import { errorMessage } from '@/utils/format';

const dt = (m: number) => `${(m / 1000).toFixed(3)} DT`;
const DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function Stat({ label, millimes, rides }: { label: string; millimes: number; rides: number }) {
  return (
    <View className="min-w-[47%] flex-1 rounded-3xl border border-line bg-white p-4">
      <Text className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</Text>
      <Text className="mt-1 text-xl font-extrabold text-ink">{dt(millimes)}</Text>
      <Text className="text-xs text-muted">{rides} course{rides > 1 ? 's' : ''}</Text>
    </View>
  );
}

/** Espace revenus du chauffeur : aujourd'hui, semaine, mois, total + graphique 7 jours */
export function EarningsView() {
  const [data, setData] = useState<DriverEarnings | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try { setData(await driverApi.earnings()); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return <View className="flex-1 items-center justify-center bg-surface p-8">
      {error ? <Text className="text-center text-brand">{error}</Text> : <ActivityIndicator color={colors.brand} />}
    </View>;
  }
  const max = Math.max(1, ...data.days.map((d) => d.millimes));

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <View className="rounded-3xl bg-ink p-5">
        <Text className="text-sm text-white/70">Revenus totaux</Text>
        <Text className="mt-1 text-3xl font-extrabold text-white">{dt(data.total.millimes)}</Text>
        <Text className="mt-1 text-white/70">{data.total.rides} courses · {data.total.km.toFixed(1)} km</Text>
      </View>

      <View className="flex-row flex-wrap gap-3">
        <Stat label="Aujourd'hui" {...data.today} />
        <Stat label="Cette semaine" {...data.week} />
        <Stat label="Ce mois" {...data.month} />
      </View>

      <View className="rounded-3xl border border-line bg-white p-4">
        <Text className="mb-4 font-bold text-ink">7 derniers jours</Text>
        <View className="h-36 flex-row items-end justify-between gap-2">
          {data.days.map((d) => (
            <View key={d.date} className="flex-1 items-center justify-end gap-1">
              <View style={{ height: Math.max(4, (d.millimes / max) * 110) }} className={`w-full rounded-lg ${d.millimes ? 'bg-brand' : 'bg-line'}`} />
              <Text className="text-xs text-muted">{DAYS[new Date(`${d.date}T12:00:00`).getDay()]}</Text>
            </View>
          ))}
        </View>
      </View>
      {!!error && <Text className="text-center text-brand">{error}</Text>}
    </ScrollView>
  );
}