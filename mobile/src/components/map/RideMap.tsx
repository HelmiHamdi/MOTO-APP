/*import { useEffect, useRef } from 'react';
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
}*/

import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '@/constants/colors';
import { TUNIS, TUNISIA_BOUNDS } from '@/constants/map';
import type { Coordinate, DriverPosition, Place } from '@/types';

// Identification exigée par OpenStreetMap
const APP_ID = 'MotoTN/1.0 (contact: helmihamdi97@gmail.com)';
const APP_URL = 'https://github.com/HelmiHamdi/MOTO-APP';

const toCoordinate = (p: { lat: number; lng: number }) => ({ latitude: p.lat, longitude: p.lng });

const { northEast: ne, southWest: sw } = TUNISIA_BOUNDS;

const HTML = `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; }
  .moto { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;
    border-radius: 50%; border: 2px solid #fff; background: #0a0a0a; font-size: 22px; box-sizing: border-box; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var send = function (data) { window.ReactNativeWebView.postMessage(JSON.stringify(data)); };
  var map = L.map('map', {
    zoomControl: false, minZoom: 6,
    maxBounds: [[${sw.latitude}, ${sw.longitude}], [${ne.latitude}, ${ne.longitude}]]
  }).setView([${TUNIS.latitude}, ${TUNIS.longitude}], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | OSRM'
  }).addTo(map);

  var trip = L.layerGroup().addTo(map);
  var driverMarker = null;
  var point = function (p) { return [p.latitude, p.longitude]; };
  var dot = function (p, color, title) {
    var label = document.createElement('div');
    label.textContent = title + (p.name ? ' : ' + p.name.split(',').slice(0, 2).join(',') : '');
    L.circleMarker(point(p), { radius: 10, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 })
      .bindTooltip(label, { permanent: true, direction: 'top', offset: [0, -10] }).addTo(trip);
  };

  window.setTrip = function (d) {
    trip.clearLayers();
    if (d.path.length) L.polyline(d.path.map(point), { color: d.color, weight: 5 }).addTo(trip);
    if (d.pickup) dot(d.pickup, '#16a34a', 'Départ');
    if (d.dropoff) dot(d.dropoff, '#dc2626', 'Arrivée');
    var points = d.path.length ? d.path : [d.pickup, d.dropoff].filter(Boolean);
    if (points.length > 1) map.fitBounds(points.map(point), { paddingTopLeft: [60, 80], paddingBottomRight: [60, 60] });
    else if (points.length === 1) map.setView(point(points[0]), 15);
  };

  var frame = null;
  // Déplace la moto en glissant jusqu'à la nouvelle position, et la garde visible
  window.setDriver = function (p) {
    cancelAnimationFrame(frame);
    if (!p) { if (driverMarker) { driverMarker.remove(); driverMarker = null; } return; }
    if (!driverMarker) {
      var icon = L.divIcon({ className: '', html: '<div class="moto">🏍️</div>', iconSize: [40, 40], iconAnchor: [20, 20] });
      driverMarker = L.marker(point(p), { icon: icon, title: 'Chauffeur' }).addTo(map);
    } else {
      var from = driverMarker.getLatLng(), start = null;
      var move = function (now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / 1000, 1);
        driverMarker.setLatLng([from.lat + (p.latitude - from.lat) * t, from.lng + (p.longitude - from.lng) * t]);
        if (t < 1) frame = requestAnimationFrame(move);
      };
      frame = requestAnimationFrame(move);
    }
    if (!map.getBounds().pad(-0.15).contains(point(p))) map.panTo(point(p));
  };

  map.on('click', function (e) { send({ type: 'press', lat: e.latlng.lat, lng: e.latlng.lng }); });
  send({ type: 'ready' });
</script>
</body>
</html>`;

interface Props {
  pickup?: Place | null;
  dropoff?: Place | null;
  path?: Coordinate[];
  driver?: DriverPosition | null;
  onSelect?: (place: Place) => void;
}

export function RideMap({ pickup, dropoff, path, driver, onSelect }: Props) {
  const web = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const lastPress = useRef(0);

  // Demande au serveur le nom du lieu touché ; seul le dernier appui compte
  const selectPoint = async (lat: number, lng: number) => {
    const id = ++lastPress.current;
    let address = `Point ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/geo/reverse?lat=${lat}&lng=${lng}`);
      if (res.ok) address = (await res.json()).address || address;
    } catch {
      // Serveur injoignable : on garde les coordonnées
    }
    if (id === lastPress.current) onSelect?.({ lat, lng, address });
  };

  const call = (fn: 'setTrip' | 'setDriver', data: unknown) =>
    web.current?.injectJavaScript(`window.${fn}(${JSON.stringify(data)}); true;`);

  useEffect(() => {
    if (!ready) return;
    call('setTrip', {
      pickup: pickup ? { ...toCoordinate(pickup), name: pickup.address } : null,
      dropoff: dropoff ? { ...toCoordinate(dropoff), name: dropoff.address } : null,
      path: path ?? [],
      color: colors.brand,
    });
  }, [ready, pickup, dropoff, path]);

  useEffect(() => {
    if (ready) call('setDriver', driver ? toCoordinate(driver) : null);
  }, [ready, driver]);

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={web}
        style={{ flex: 1 }}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: APP_URL }}
        applicationNameForUserAgent={APP_ID}
        nestedScrollEnabled
        onLoadStart={() => setReady(false)}
        onShouldStartLoadWithRequest={(request) => {
          // Le lien d'attribution s'ouvre dans le navigateur
          if (request.url.includes('openstreetmap.org/copyright')) {
            Linking.openURL(request.url);
            return false;
          }
          return true;
        }}
        onMessage={(event) => {
          const data = JSON.parse(event.nativeEvent.data);
          if (data.type === 'ready') setReady(true);
          if (data.type === 'press') {
            if (onSelect) selectPoint(data.lat, data.lng);
          }
        }}
      />
    </View>
  );
}