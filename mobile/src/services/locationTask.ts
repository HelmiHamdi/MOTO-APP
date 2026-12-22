import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { ApiError, getAuthToken, request, setAuthToken } from './http';
import { storage } from './storage';

const LOCATION_TASK = 'mototn-driver-location';

export async function stopBackgroundLocation() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

export async function startBackgroundLocation() {
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 10000,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    activityType: Location.ActivityType.AutomotiveNavigation,
    foregroundService: {
      notificationTitle: 'Vous êtes disponible',
      notificationBody: 'Votre position est partagée pour recevoir des courses.',
    },
  });
}

// Doit être défini au niveau global : le système peut l'appeler sans ouvrir d'écran
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error) return;
  const last = data?.locations?.[data.locations.length - 1];
  if (!last) return;
  try {
    if (!getAuthToken()) setAuthToken(await storage.getToken());
    if (!getAuthToken()) return await stopBackgroundLocation();
    await request('/driver/location', { lat: last.coords.latitude, lng: last.coords.longitude });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) await stopBackgroundLocation();
  }
});