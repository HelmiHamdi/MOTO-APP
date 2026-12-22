import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { Alert } from 'react-native';
import * as Location from 'expo-location';
import type { Socket } from 'socket.io-client';
import { startBackgroundLocation, stopBackgroundLocation } from '@/services/locationTask';
import type { DriverPosition } from '@/types';

// Explication affichée avant la demande d'autorisation
const explain = () => new Promise<void>((resolve) => {
  Alert.alert(
    'Position en arrière-plan',
    'Moto TN utilise votre position même quand l’application est fermée ou non affichée, tant que vous êtes disponible, pour vous proposer des courses. Choisissez « Toujours autoriser ».',
    [{ text: 'Continuer', onPress: () => resolve() }],
    { cancelable: false },
  );
});

// Envoie la position du chauffeur tant qu'il est en ligne
export function useLocationSharing(online: boolean, socket: RefObject<Socket | null>) {
  const position = useRef<DriverPosition | null>(null);
  const send = useCallback(() => {
    if (position.current && socket.current?.connected) socket.current.emit('location', position.current);
  }, [socket]);

  useEffect(() => {
    if (!online) {
      position.current = null;
      stopBackgroundLocation().catch(() => {});
      return;
    }
    let watcher: Location.LocationSubscription | undefined;
    let stopped = false;

    const startBackground = async () => {
      let { granted } = await Location.getBackgroundPermissionsAsync();
      if (!granted) {
        await explain();
        ({ granted } = await Location.requestBackgroundPermissionsAsync());
      }
      if (stopped) return;
      if (!granted) {
        Alert.alert('GPS', 'Sans l’autorisation « Toujours », gardez l’application ouverte pour recevoir des courses.');
        return;
      }
      await startBackgroundLocation();
      if (stopped) await stopBackgroundLocation();
    };

    (async () => {
      watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        ({ coords }) => { position.current = { lat: coords.latitude, lng: coords.longitude }; send(); },
      );
      if (stopped) return watcher.remove();
      await startBackground().catch(() => Alert.alert('GPS', 'Suivi en arrière-plan indisponible : gardez l’application ouverte.'));
    })().catch(() => Alert.alert('GPS', 'Impossible de lire votre position'));

    const heartbeat = setInterval(send, 10000);
    return () => {
      stopped = true;
      watcher?.remove();
      clearInterval(heartbeat);
      stopBackgroundLocation().catch(() => {});
    };
  }, [online, send]);

  return send;
}