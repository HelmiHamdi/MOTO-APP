import { View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { ActiveRide } from '@/components/driver/ActiveRide';
import { OfferCard } from '@/components/driver/OfferCard';
import { OnlinePanel } from '@/components/driver/OnlinePanel';
import { PendingApproval } from '@/components/driver/PendingApproval';
import { RideMap } from '@/components/map/RideMap';
import { Sheet } from '@/components/ui/Sheet';
import { useAuth } from '@/context/AuthContext';
import { useDriverRide } from '@/hooks/useDriverRide';
import type { Session } from '@/types';

function KeepAwake() {
  useKeepAwake();
  return null;
}

function DriverHome({ session }: { session: Session }) {
  const d = useDriverRide(session);
  const shown = d.ride ?? d.offer;
  return (
    <View className="flex-1 bg-white">
      {d.online && <KeepAwake />}
      <RideMap pickup={shown?.pickup} dropoff={shown?.dropoff} path={shown?.path} />
      <Sheet>
        {d.ride ? <ActiveRide ride={d.ride} onAdvance={d.advance} busy={d.busy} />
          : d.offer ? <OfferCard offer={d.offer} onAccept={d.accept} onRefuse={d.refuse} busy={d.busy} />
          : <OnlinePanel online={d.online} stats={d.stats} onToggle={d.toggleOnline} busy={d.busy} />}
      </Sheet>
    </View>
  );
}

export default function Dashboard() {
  const { session } = useAuth();
  if (!session) return null;
  // Une course en cours doit pouvoir être terminée même si l'approbation vient d'être retirée
  return session.user.driver?.approved || session.activeRide ? <DriverHome session={session} /> : <PendingApproval />;
}