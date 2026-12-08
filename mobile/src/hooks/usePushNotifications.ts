import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { authApi } from '@/services/api';

// Affiche aussi la notification quand l'app est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Demande l'autorisation, récupère le jeton Expo et l'envoie au serveur (à appeler quand l'utilisateur est connecté) */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !Device.isDevice) return;
    let cancelled = false;
    (async () => {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('rides', {
            name: 'Courses', importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 300, 200, 300], sound: 'default',
          });
        }
        let { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
        if (status !== 'granted' || cancelled) return;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
        const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
        if (!cancelled) await authApi.savePushToken(data);
      } catch (e) {
        console.warn('Push non activé :', e instanceof Error ? e.message : e);
      }
    })();
    return () => { cancelled = true; };
  }, [enabled]);
}