import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { PersonCard } from '@/components/shared/PersonCard';
import { Route } from '@/components/shared/Route';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { STATUS } from '@/constants/status';
import { money } from '@/utils/format';
import type { Ride } from '@/types';

export function RideTracking({ ride, onCancel, onReset, busy }: { ride: Ride; onCancel: () => void; onReset: () => void; busy: boolean }) {
  const confirmCancel = () => Alert.alert('Annuler la course ?', undefined, [
    { text: 'Non', style: 'cancel' },
    { text: 'Oui, annuler', style: 'destructive', onPress: onCancel },
  ]);
  return (
    <>
      <View className="flex-row items-center justify-between">
        <Badge {...STATUS[ride.status]} />
        <Text className="text-2xl font-extrabold text-ink">{money(ride.priceMillimes)}</Text>
      </View>
      {ride.status === 'searching' && (
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color={colors.brand} />
          <Text className="flex-1 text-muted">Nous contactons le chauffeur le plus proche…</Text>
        </View>
      )}
      {ride.driver && <PersonCard name={ride.driver.name} phone={ride.driver.phone} detail={`${ride.driver.driver?.motoModel} · ${ride.driver.driver?.plate}`} />}
      <Route pickup={ride.pickup} dropoff={ride.dropoff} />
      {ride.status === 'no_driver' && <Button title="Nouvelle recherche" icon="refresh" onPress={onReset} />}
      {['searching', 'accepted', 'arrived'].includes(ride.status) && <Button title="Annuler la course" variant="danger" onPress={confirmCancel} loading={busy} />}
    </>
  );
}
