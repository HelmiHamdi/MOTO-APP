import { Text, View } from 'react-native';
import { Route } from '@/components/shared/Route';
import { Button } from '@/components/ui/Button';
import { Stat } from '@/components/ui/Stat';
import { km, money } from '@/utils/format';
import type { Quote } from '@/types';

export function QuoteCard({ quote, onAccept, onRefuse, busy }: { quote: Quote; onAccept: () => void; onRefuse: () => void; busy: boolean }) {
  return (
    <>
      <Route pickup={quote.pickup} dropoff={quote.dropoff} />
      <View className="flex-row gap-2">
        <Stat icon="cash-outline" label="Tarif" value={money(quote.priceMillimes)} />
        <Stat icon="navigate-outline" label="Distance" value={km(quote.distanceKm)} />
        <Stat icon="time-outline" label="Durée" value={`${quote.durationMin} min`} />
      </View>
      {quote.estimated && <Text className="text-center text-warning">Distance estimée (mode test)</Text>}
      <Button title={`Accepter · ${money(quote.priceMillimes)}`} icon="checkmark-circle" onPress={onAccept} loading={busy} />
      <Button title="Refuser" variant="soft" onPress={onRefuse} />
    </>
  );
}
