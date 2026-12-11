# Plateforme de Vote en Ligne EMSI (Projet NoSQL)

Plateforme web de vote électronique sécurisée, réservée aux étudiants de l'**EMSI**, développée avec une architecture MERN (MongoDB, Express, React, Node.js) et Mongoose.

## 🎯 Fonctionnalités Clés
- **Espace Étudiant** : Authentification stricte par matricule, consultation des scrutins selon l'éligibilité (filière/classe), vote anonyme à tour unique, consultation des résultats publiés.
- **Espace Administrateur** : Création et gestion des scrutins/candidats, import massif d'étudiants via fichier CSV, supervision de la participation en temps réel et publication des résultats.
- **Sécurité & Intégrité NoSQL** :
  - **Secret du vote** : Découplage strict entre l'identité des votants (`voters`) et les bulletins anonymes (`votes`).
  - **Unicité du vote** : Index unique composé `{ electionId: 1, userId: 1 }` empêchant tout double vote au niveau du moteur MongoDB.
  - **Validation native de schéma** : `$jsonSchema` validators intégrés dans MongoDB, vérifiables directement dans **MongoDB Compass**.

---

## 🛠️ Stack Technique
- **Base de données** : MongoDB 6+ / 7+ (local) & MongoDB Compass
- **ODM** : Mongoose 8
- **Back-end** : Node.js (ES Modules) + Express + JWT (cookie httpOnly) + Zod + bcryptjs
- **Front-end** : React 19 (Vite) + Tailwind CSS + React Router v7 + Axios + Lucide Icons

---

## 🚀 Démarrage Rapide

### 1. Prérequis
- [Node.js](https://nodejs.org/) (v18+)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) lancé sur `localhost:27017`
- [MongoDB Compass](https://www.mongodb.com/products/tools/compass)

### 2. Installation
```bash
# Installation de toutes les dépendances (racine, backend, frontend)
npm run install:all
```

### 3. Variables d'environnement
Créez le fichier `.env` dans `backend/` à partir de `backend/.env.example` :
```ini
PORT=5000
MONGODB_URI=mongodb://localhost:27017/vote_emsi
JWT_SECRET=super_secret_jwt_key_emsi_2026_change_in_production
JWT_EXPIRES_IN=24h
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

Et dans `frontend/` à partir de `frontend/.env.example` :
```ini
VITE_API_URL=http://localhost:5000/api
```

### 4. Peuplement initial (Seed)
```bash
# Initialise la base avec les index, les $jsonSchema, 1 admin et des étudiants de test
npm run seed
```

### 5. Lancement de l'application
```bash
# Lancement simultané du backend (port 5000) et du frontend (port 5173)
npm run dev
```

---

## 📁 Structure du Projet
- `/backend` : API REST, modèles Mongoose, validation $jsonSchema, middlewares JWT/RBAC.
- `/frontend` : Interface utilisateur React avec Tailwind CSS et gestion des sessions.
- `/data` : Jeux de données JSON/CSV importables directement dans MongoDB Compass.
- `/docs` : Guide MongoDB Compass et pipelines d'agrégation (`pipelines.md`).

---

## 🧭 Utilisation & Démonstration avec MongoDB Compass

### 1. Connexion à la base locale
1. Ouvrez **MongoDB Compass**.
2. Collez l'URI : `mongodb://localhost:27017/vote_emsi` et cliquez sur **Connect**.
3. Lancez une première fois le backend (`npm run dev:backend`) ou le script de seed (`npm run seed`) pour que la base `vote_emsi`, les 6 collections, les index et les `$jsonSchema` soient créés automatiquement.

### 2. Importer les données JSON de test (`/data`)
Si vous souhaitez importer manuellement les jeux de données via Compass :
1. Sélectionnez la collection cible (`users`, `elections` ou `candidates`) dans la base `vote_emsi`.
2. Cliquez sur **Add Data > Import JSON or CSV file**.
3. Sélectionnez le fichier correspondant dans `/data/` (`users.json`, `elections.json`, `candidates.json`).
   - *Comptes de test dans `users.json` :*
     - Admin : `ADMIN001` / `Admin@2026`
     - Étudiants (Rabat, Casa, Marrakech, Tanger) : `R-2026-0001`, `C-2026-0001`, `M-2026-0001`, `T-2026-0001` / `Emsi@2026`

### 3. Vérifier chaque collection dans Compass
- **Collection `users`** :
  - Onglet **Indexes** : vérifier l'index unique `matricule_1`.
  - Onglet **Validation** : vérifier les règles `$jsonSchema` (`matricule`, `nom`, `prenom`, `passwordHash`, `role`).
- **Collection `elections`** :
  - Onglet **Indexes** : vérifier l'index `statut_1`.
  - Onglet **Validation** : vérifier le `$jsonSchema` (`statut` dans `['brouillon', 'ouvert', 'clos']`).
- **Collection `voters`** :
  - Onglet **Indexes** : vérifier l'index composé **unique** `electionId_1_userId_1` (empêche le double vote au niveau moteur).
- **Collection `votes`** :
  - Onglet **Documents** : vérifier qu'aucun champ `userId` n'est stocké (vote 100% secret).
  - Onglet **Validation** : vérifier le `$jsonSchema` (`electionId` et `candidateId` en `objectId`).

### 4. Exécuter les pipelines d'agrégation
1. Ouvrez la collection `votes` ou `elections` dans Compass.
2. Allez dans l'onglet **Aggregations**.
3. Activez le mode texte/JSON et collez les pipelines disponibles dans [docs/pipelines.md](docs/pipelines.md).
