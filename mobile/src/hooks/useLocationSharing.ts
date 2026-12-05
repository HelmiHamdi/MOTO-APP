import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { Alert } from 'react-native';
import * as Location from 'expo-location';
import type { Socket } from 'socket.io-client';
import type { DriverPosition } from '@/types';

// Envoie la position du chauffeur tant qu'il est en ligne (application ouverte)
export function useLocationSharing(online: boolean, socket: RefObject<Socket | null>) {
  const position = useRef<DriverPosition | null>(null);
  const send = useCallback(() => {
    if (position.current && socket.current?.connected) socket.current.emit('location', position.current);
  }, [socket]);

  useEffect(() => {
    if (!online) return;
    let watcher: Location.LocationSubscription | undefined;
    let stopped = false;
    (async () => {
      watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        ({ coords }) => { position.current = { lat: coords.latitude, lng: coords.longitude }; send(); },
      );
      if (stopped) watcher.remove();
    })().catch(() => Alert.alert('GPS', 'Impossible de lire votre position'));
    const heartbeat = setInterval(send, 10000);
    return () => { stopped = true; watcher?.remove(); clearInterval(heartbeat); };
  }, [online, send]);

  return send;
}
