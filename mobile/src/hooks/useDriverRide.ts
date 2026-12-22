import { useEffect, useRef, useState } from 'react';
import { AppState, Vibration } from 'react-native';
import * as Location from 'expo-location';
import type { Socket } from 'socket.io-client';
import { authApi, driverApi } from '@/services/api';
import { createSocket } from '@/services/socket';
import { useAction } from './useAction';
import { useDriverStats } from './useDriverStats';
import { useLocationSharing } from './useLocationSharing';
import type { Ride, RideStatus, Session } from '@/types';

const ACTIVE: RideStatus[] = ['accepted', 'arrived', 'started'];

export function useDriverRide(session: Session) {
  const [online, setOnline] = useState(!!session.user.driver?.online);
  const [offer, setOffer] = useState<Ride | null>(session.offer);
  const [ride, setRide] = useState<Ride | null>(session.activeRide);
  const socket = useRef<Socket | null>(null);
  const { busy, run } = useAction();
  const { stats, reload } = useDriverStats();
  const send = useLocationSharing(online, socket);

  useEffect(() => {
    const s = createSocket();
    socket.current = s;

    const sync = () => {
      authApi.me().then((me) => {
        setOnline(!!me.user.driver?.online);
        setOffer(me.offer);
        setRide(me.activeRide);
      }).catch(() => {});
    };

    s.on('connect', () => { send(); sync(); });
    s.on('ride:offer', (o: Ride) => { setOffer(o); Vibration.vibrate([0, 600, 300, 600]); });
    s.on('ride:offer-closed', () => setOffer(null));
    s.on('ride:update', (r: Ride) => {
      const active = ACTIVE.includes(r.status);
      setOffer((o) => (o?._id === r._id && r.status !== 'searching' ? null : o));
      // La mise à jour d'une ancienne course ne doit pas effacer la course en cours
      setRide((current) => (active ? r : current?._id === r._id ? null : current));
      if (!active) reload();
    });

    // Retour au premier plan (ex. après une notification) : on se resynchronise
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (!s.connected) s.connect();
      else { send(); sync(); }
    });

    return () => { sub.remove(); s.disconnect(); };
  }, [send, reload]);

  return {
    online, offer, ride, stats, busy,
    toggleOnline: () => run(async () => {
      if (!online) {
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!granted) throw new Error('Autorisez la localisation pour recevoir des courses');
      }
      const result = await driverApi.setOnline(!online);
      setOnline(result.online);
      if (!result.online) setOffer(null);
    }),
    accept: () => run(async () => {
      if (!offer) return;
      try { setRide(await driverApi.accept(offer._id)); } finally { setOffer(null); }
    }),
    refuse: () => run(async () => {
      if (!offer) return;
      try { await driverApi.refuse(offer._id); } finally { setOffer(null); }
    }),
    advance: (status: RideStatus) => run(async () => {
      if (!ride) return;
      const updated = await driverApi.setStatus(ride._id, status);
      if (updated.status === 'completed') { setRide(null); reload(); } else setRide(updated);
    }),
  };
}