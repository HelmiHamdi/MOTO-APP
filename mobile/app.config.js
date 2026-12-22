const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY || '';
const iosKey = process.env.GOOGLE_MAPS_IOS_KEY || '';

export default {
  expo: {
    name: 'Ridengo',
    // slug, scheme et identifiants de package gardés : les changer casserait le lien EAS et le publish sur les stores
    slug: 'moto-tn',
    scheme: 'mototn',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    icon: './assets/images/icon.png',
    splash: {
      image: './assets/images/logo.png',
      resizeMode: 'contain',
      backgroundColor: '#0B5ED7',
    },
    android: {
      package: 'tn.moto.app',
      // Firebase (notifications push Android)
      googleServicesFile: './google-services.json',
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#0B5ED7',
      },
      config: { googleMaps: { apiKey: mapsKey } },
    },
    ios: { bundleIdentifier: 'tn.moto.app', config: { googleMapsApiKey: iosKey } },
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-web-browser',
      'expo-notifications',
      ['expo-image-picker', { photosPermission: 'Pour envoyer vos documents de chauffeur.' }],
      [
        'expo-location',
        {
          locationWhenInUsePermission: 'Votre position sert à trouver le chauffeur le plus proche.',
          locationAlwaysAndWhenInUsePermission:
            'Si vous êtes chauffeur et disponible, votre position est partagée même en arrière-plan pour vous proposer des courses.',
          // Suivi du chauffeur en arrière-plan
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
          isIosBackgroundLocationEnabled: true,
        },
      ],
    ],
    extra: {
      iosGoogleMaps: !!iosKey,
      eas: { projectId: 'f864c826-366b-45ae-a513-ddc91280deea' },
    },
  },
};