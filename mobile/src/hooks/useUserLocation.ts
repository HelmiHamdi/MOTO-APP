import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { TUNISIA_BOUNDS } from '@/constants/map';
import type { Place } from '@/types';

// Position actuelle du client, retenue seulement si elle est en Tunisie
export function useUserLocation() {
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return;
      const { coords } = await Location.getCurrentPositionAsync({});
      const { northEast, southWest } = TUNISIA_BOUNDS;
      const inside = coords.latitude > southWest.latitude && coords.latitude < northEast.latitude &&
        coords.longitude > southWest.longitude && coords.longitude < northEast.longitude;
      if (inside) setPlace({ lat: coords.latitude, lng: coords.longitude, address: 'Ma position actuelle' });
    })().catch(() => {});
  }, []);
  return place;
}
