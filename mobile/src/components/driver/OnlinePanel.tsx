import { Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Stat } from '@/components/ui/Stat';
import { km, money } from '@/utils/format';
import type { DriverStats } from '@/types';

export function StatsRow({ stats }: { stats: DriverStats | null }) {
  return (
    <View className="flex-row gap-2">
      <Stat icon="bicycle-outline" label="Courses" value={String(stats?.rides ?? '—')} />
      <Stat icon="navigate-outline" label="Distance" value={stats ? km(stats.km) : '—'} />
      <Stat icon="wallet-outline" label="Total" value={stats ? money(stats.totalMillimes) : '—'} />
    </View>
  );
}

export function OnlinePanel({ online, stats, onToggle, busy }: { online: boolean; stats: DriverStats | null; onToggle: () => void; busy: boolean }) {
  return (
    <>
      <Badge label={online ? '● En ligne' : '○ Hors ligne'} tone={online ? 'success' : 'muted'} />
      <Text className="text-xl font-extrabold text-ink">{online ? 'En attente d’une course…' : 'Prêt à rouler ?'}</Text>
      <StatsRow stats={stats} />
      <Button title={online ? 'Passer hors ligne' : 'Passer en ligne'} icon="power" variant={online ? 'dark' : 'success'} onPress={onToggle} loading={busy} />
    </>
  );
}
