import { KeyboardAvoidingView } from 'react-native';
import { ArrivalConfirm } from '@/components/client/ArrivalConfirm';
import { PlaceSelector } from '@/components/client/PlaceSelector';
import { QuoteCard } from '@/components/client/QuoteCard';
import { RideTracking } from '@/components/client/RideTracking';
import { RideMap } from '@/components/map/RideMap';
import { Sheet } from '@/components/ui/Sheet';
import { useAuth } from '@/context/AuthContext';
import { useClientRide } from '@/hooks/useClientRide';
import type { Session } from '@/types';

function ClientHome({ session }: { session: Session }) {
  const c = useClientRide(session.activeRide);
  const { ride, quote } = c;
  const last = ride?.driver?.driver?.location?.coordinates;
  const driver = ride?.driver ? c.driverPosition ?? (last ? { lat: last[1], lng: last[0] } : null) : null;

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-white">
      <RideMap
        pickup={ride?.pickup ?? c.places.pickup}
        dropoff={ride?.dropoff ?? c.places.dropoff}
        path={ride?.path ?? quote?.path}
        driver={driver}
        vehicle={ride?.driver?.driver?.vehicleType}
        onSelect={ride || quote ? undefined : c.choose}
      />
      <Sheet>
        {ride?.status === 'completed' ? <ArrivalConfirm key={ride._id} ride={ride} onAnswer={c.confirmArrival} busy={c.busy} />
          : ride ? <RideTracking ride={ride} onCancel={c.cancel} onReset={c.reset} busy={c.busy} />
          : quote ? <QuoteCard quote={quote} onAccept={c.order} onRefuse={c.clearQuote} busy={c.busy} />
          : <PlaceSelector places={c.places} selecting={c.selecting} vehicleType={c.vehicleType} onVehicleType={c.setVehicleType}
              onSelectField={c.setSelecting} onSearch={c.search} onSubmit={c.askPrice} busy={c.busy} />}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

export default function Home() {
  const { session } = useAuth();
  return session ? <ClientHome session={session} /> : null;
}