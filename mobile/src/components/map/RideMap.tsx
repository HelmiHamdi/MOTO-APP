import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import type MapView from 'react-native-maps';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';
import { TUNIS, TUNISIA_BOUNDS } from '@/constants/map';
import type { Coordinate, DriverPosition, Place } from '@/types';
import { SafeMap } from './SafeMap';

// Google Maps sur Android ; sur iOS seulement dans un build avec clé
const PROVIDER = Platform.OS === 'android' || Constants.expoConfig?.extra?.iosGoogleMaps ? PROVIDER_GOOGLE : undefined;
const toCoordinate = (p: { lat: number; lng: number }) => ({ latitude: p.lat, longitude: p.lng });

interface Props {
  pickup?: Place | null;
  dropoff?: Place | null;
  path?: Coordinate[];
  driver?: DriverPosition | null;
  onSelect?: (place: Place) => void;
}

export function RideMap({ pickup, dropoff, path, driver, onSelect }: Props) {
  const map = useRef<MapView>(null);

  useEffect(() => {
    const points = path?.length ? path : [pickup, dropoff].filter((p): p is Place => !!p).map(toCoordinate);
    if (points.length > 1) map.current?.fitToCoordinates(points, { edgePadding: { top: 80, right: 60, bottom: 60, left: 60 } });
    else if (points.length === 1) map.current?.animateToRegion({ ...points[0], latitudeDelta: 0.04, longitudeDelta: 0.04 });
  }, [pickup, dropoff, path]);

  return (
    <SafeMap
      ref={map}
      provider={PROVIDER}
      style={{ flex: 1 }}
      initialRegion={TUNIS}
      showsUserLocation
      onMapReady={() => map.current?.setMapBoundaries?.(TUNISIA_BOUNDS.northEast, TUNISIA_BOUNDS.southWest)}
      onPress={onSelect && ((e) => {
        const { latitude, longitude } = e.nativeEvent.coordinate;
        onSelect({ lat: latitude, lng: longitude, address: `Point ${latitude.toFixed(5)}, ${longitude.toFixed(5)}` });
      })}
    >
      {pickup && <Marker coordinate={toCoordinate(pickup)} title="Départ" pinColor="green" />}
      {dropoff && <Marker coordinate={toCoordinate(dropoff)} title="Arrivée" pinColor="red" />}
      {driver && (
        <Marker coordinate={toCoordinate(driver)} title="Chauffeur" anchor={{ x: 0.5, y: 0.5 }}>
          <View className="h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-ink">
            <Ionicons name="bicycle" size={22} color="#fff" />
          </View>
        </Marker>
      )}
      {path && <Polyline coordinates={path} strokeWidth={5} strokeColor={colors.brand} />}
    </SafeMap>
  );
}