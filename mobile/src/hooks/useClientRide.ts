import { useCallback, useEffect, useState } from 'react';
import { authApi, rideApi } from '@/services/api';
import { createSocket } from '@/services/socket';
import { useAction } from './useAction';
import { useUserLocation } from './useUserLocation';
import type { DriverPosition, Place, Quote, Ride, RideStatus } from '@/types';

export type Field = 'pickup' | 'dropoff';
const FINAL: RideStatus[] = ['confirmed', 'disputed', 'cancelled'];

export function useClientRide(initialRide: Ride | null) {
  const [places, setPlaces] = useState<Record<Field, Place | null>>({ pickup: null, dropoff: null });
  const [selecting, setSelecting] = useState<Field>('pickup');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [ride, setRide] = useState<Ride | null>(initialRide);
  const [driverPosition, setDriverPosition] = useState<DriverPosition | null>(null);
  const { busy, run } = useAction();
  const here = useUserLocation();

  useEffect(() => {
    if (!here) return;
    setPlaces((p) => (p.pickup ? p : { ...p, pickup: here }));
    setSelecting('dropoff');
  }, [here]);

  // Temps réel : état de la course et position du chauffeur
  useEffect(() => {
    const socket = createSocket();
    socket.on('connect', () => {
      authApi.me()
        .then((me) => setRide((prev) => me.activeRide ?? (prev?.status === 'no_driver' ? prev : null)))
        .catch(() => {});
    });
    socket.on('ride:update', (r: Ride) => setRide(FINAL.includes(r.status) ? null : r));
    socket.on('driver:location', setDriverPosition);
    return () => { socket.disconnect(); };
  }, []);

  const choose = useCallback((place: Place) => {
    setQuote(null);
    setPlaces((p) => ({ ...p, [selecting]: place }));
    if (selecting === 'pickup') setSelecting('dropoff');
  }, [selecting]);

  const reset = () => {
    setRide(null); setQuote(null); setDriverPosition(null);
    setPlaces({ pickup: here, dropoff: null });
    setSelecting(here ? 'dropoff' : 'pickup');
  };

  return {
    places, selecting, setSelecting, choose, quote, ride, driverPosition, busy, reset,
    clearQuote: () => setQuote(null),
    search: (text: string) => run(async () => {
      const [first] = await rideApi.search(text);
      if (!first) throw new Error('Adresse introuvable. Touchez la carte pour choisir le lieu.');
      choose(first);
    }),
    askPrice: () => run(async () => {
      if (places.pickup && places.dropoff) setQuote(await rideApi.quote(places.pickup, places.dropoff));
    }),
    order: () => run(async () => { if (quote) { setRide(await rideApi.create(quote._id)); setQuote(null); } }),
    cancel: () => run(async () => { if (ride) { await rideApi.cancel(ride._id); reset(); } }),
    confirmArrival: (ok: boolean, rating: number, comment: string) =>
      run(async () => { if (ride) { await rideApi.feedback(ride._id, ok, rating, comment); reset(); } }),
  };
}
