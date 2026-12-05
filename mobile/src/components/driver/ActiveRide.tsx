import { Alert, Text, View } from 'react-native';
import { PersonCard } from '@/components/shared/PersonCard';
import { Route } from '@/components/shared/Route';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { STATUS } from '@/constants/status';
import { money } from '@/utils/format';
import { openDirections } from '@/utils/links';
import type { Ride, RideStatus } from '@/types';

const STEPS: Partial<Record<RideStatus, { next: RideStatus; label: string }>> = {
  accepted: { next: 'arrived', label: 'Je suis arrivé au départ' },
  arrived: { next: 'started', label: 'Démarrer la course' },
  started: { next: 'completed', label: 'Client déposé : terminer' },
};

export function ActiveRide({ ride, onAdvance, busy }: { ride: Ride; onAdvance: (s: RideStatus) => void; busy: boolean }) {
  const step = STEPS[ride.status];
  const advance = () => {
    if (!step) return;
    if (step.next !== 'completed') return onAdvance(step.next);
    Alert.alert('Terminer la course ?', `Montant à encaisser : ${money(ride.priceMillimes)}`, [
      { text: 'Pas encore', style: 'cancel' },
      { text: 'Terminer', onPress: () => onAdvance('completed') },
    ]);
  };
  return (
    <>
      <View className="flex-row items-center justify-between">
        <Badge {...STATUS[ride.status]} />
        <Text className="text-2xl font-extrabold text-ink">{money(ride.priceMillimes)}</Text>
      </View>
      <PersonCard name={ride.client.name} phone={ride.client.phone} detail="Votre client" />
      <Route pickup={ride.pickup} dropoff={ride.dropoff} />
      <Button title="Itinéraire Google Maps" icon="navigate" variant="dark" onPress={() => openDirections(ride.status === 'started' ? ride.dropoff : ride.pickup)} />
      {step && <Button title={step.label} icon="arrow-forward-circle" variant="success" onPress={advance} loading={busy} />}
    </>
  );
}
