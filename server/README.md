# Serveur Moto TN (TypeScript + MongoDB)

Prérequis : Node.js 22.13 ou plus récent, et MongoDB.

## 1. Base de données (choisir une option)
- **A. MongoDB installé sur le PC** (MongoDB Community Server) : `MONGO_URI=mongodb://127.0.0.1:27017/moto_tn`
- **B. Docker** : `docker compose up -d` (même MONGO_URI que A)
- **C. MongoDB Atlas (en ligne)** : créer un cluster, un utilisateur, autoriser votre IP, puis
  `MONGO_URI=mongodb+srv://UTILISATEUR:MOTDEPASSE@VOTRE-CLUSTER.mongodb.net/moto_tn`

La base, les collections et les index sont créés automatiquement au démarrage.

## 2. Installation
    npm install
    cp .env.example .env

Remplir `JWT_SECRET` : `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## 3. Administrateur et démarrage
    npm run admin -- 90000000 VotreMotDePasse
    npm run dev

- API : http://localhost:4000/api
- Admin : http://localhost:4000/admin

## 4. Tests
    npm test

## Collections MongoDB
| Collection | Contenu |
|---|---|
| users | clients, chauffeurs (CIN, permis, moto, position GPS), administrateurs |
| quotes | devis de tarif, supprimés automatiquement après 10 minutes |
| rides | courses : trajet, prix, statut, étapes, réponse OK/NON du client |

## Google Maps
`GOOGLE_SERVER_KEY` : Directions API et Geocoding API. Sans clé, la distance est estimée (tests seulement).

## Structure
    server/
      config/        env, connexion MongoDB, Express, Socket.IO
      controllers/   logique : auth, courses, chauffeur, admin, position, attribution
      middleware/    authentification, erreurs, limite de tentatives
      models/        User, Ride, Quote
      public/admin/  interface administrateur
      routers/       routes de l'API
      scripts/       création de l'administrateur
      tests/         tests automatiques
      types/         types TypeScript
      utils/         géolocalisation, validation, JWT, événements
      server.ts      point d'entrée
