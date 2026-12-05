import { forwardRef } from 'react';
import { Platform, Text, View } from 'react-native';
import MapView, { type MapViewProps } from 'react-native-maps';

// Android exige une clé Google Maps écrite dans l'APK au moment du build.
// Passe EXPO_PUBLIC_MAPS_ENABLED à "true" seulement après avoir refait le build avec la clé.
const mapsReady = Platform.OS !== 'android' || process.env.EXPO_PUBLIC_MAPS_ENABLED === 'true';

export const SafeMap = forwardRef<MapView, MapViewProps>(function SafeMap(props, ref) {
  if (!mapsReady) {
    return (
      <View
        style={[
          { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEEEEE', padding: 24 },
          props.style,
        ]}
      >
        <Text style={{ color: '#555555', textAlign: 'center' }}>
          Carte indisponible : clé Google Maps absente de cette version de l'application.
        </Text>
      </View>
    );
  }
  return <MapView ref={ref} {...props} />;
});