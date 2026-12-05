const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY || '';
const iosKey = process.env.GOOGLE_MAPS_IOS_KEY || '';

export default {
  expo: {
    name: 'Moto TN',
    slug: 'moto-tn',
    scheme: 'mototn',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    android: { package: 'tn.moto.app', config: { googleMaps: { apiKey: mapsKey } } },
    ios: { bundleIdentifier: 'tn.moto.app', config: { googleMapsApiKey: iosKey } },
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-web-browser',
      ['expo-location', { locationWhenInUsePermission: 'Votre position sert à trouver le chauffeur le plus proche.' }],
    ],
    extra: {
      iosGoogleMaps: !!iosKey,
      eas: { projectId: 'f864c826-366b-45ae-a513-ddc91280deea' },
    },
  },
};