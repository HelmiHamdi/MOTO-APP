# Moto TN : application mobile (Expo SDK 54, Node 20.19.4+, TypeScript, NativeWind)

## Structure
    src/
      app/            écrans (Expo Router)
        (auth)/       welcome, login, register
        (client)/     home (carte), history, profile
        (driver)/     dashboard, trips, account
      components/     ui/ · map/ · client/ · driver/ · shared/
      context/        AuthContext (connexion automatique)
      hooks/          logique client, chauffeur, GPS, temps réel
      services/       API, Socket.IO, stockage sécurisé
      constants/      couleurs, carte, statuts
      types/ utils/

## Démarrage
1. Lancer d'abord le backend (dossier server) : `npm run dev`
2. Dans ce dossier :

       npm install
       cp .env.example .env     # EXPO_PUBLIC_API_URL=http://IP_DE_VOTRE_PC:4000
       npx expo start -c

3. Scanner le QR code avec Expo Go (même Wi-Fi). Expo Go doit être en version SDK 54 (Android : https://expo.dev/go). Pour
   utiliser vos clés Google Maps : `npx expo run:android`.

## Scénario de test
Chauffeur : s'inscrire → l'admin le valide sur http://localhost:4000/admin → « Passer en ligne ».
Client : s'inscrire → choisir départ et arrivée → « Voir le tarif » → « Accepter ».
Chauffeur : accepter → arrivé → démarrer → terminer. Client : OK ou NON.

## APK Android
`npx eas-cli build -p android --profile preview` (compte Expo requis, serveur en HTTPS).

## Limites actuelles
Le chauffeur doit garder l'application ouverte ; notifications push et SMS de vérification à ajouter.
