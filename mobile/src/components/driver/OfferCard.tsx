import { Text, View } from 'react-native';
import { Route } from '@/components/shared/Route';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { km, money } from '@/utils/format';
import type { Ride } from '@/types';

export function OfferCard({ offer, onAccept, onRefuse, busy }: { offer: Ride; onAccept: () => void; onRefuse: () => void; busy: boolean }) {
  return (
    <>
      <View className="flex-row items-center justify-between">
        <Badge label="Nouvelle course" tone="brand" />
        {offer.pickupDistanceKm != null && <Text className="text-muted">Client à {km(offer.pickupDistanceKm)}</Text>}
      </View>
      <Text className="text-4xl font-extrabold text-ink">{money(offer.priceMillimes)}</Text>
      <Text className="text-muted">Trajet de {km(offer.distanceKm)} · environ {offer.durationMin} min</Text>
      <Route pickup={offer.pickup} dropoff={offer.dropoff} />
      <Button title="Accepter la course" icon="checkmark-circle" variant="success" onPress={onAccept} loading={busy} />
      <Button title="Refuser" variant="soft" onPress={onRefuse} disabled={busy} />
    </>
  );
}
