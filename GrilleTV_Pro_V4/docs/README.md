# 📺 GrilleTV Pro — Full Design V4

Application web complète de gestion de grille de programmes télévisuels pour **Broadcast SN+**.

## 🚀 Démarrage Rapide

```bash
# Backend (Port 4000)
cd backend
npm install
npm run dev

# Frontend (Port 5173)
cd frontend
npm install
npm run dev
```

Accédez à l'application : **http://localhost:5173**

---

## ✨ Fonctionnalités Principales

### 🔐 Authentification
- Connexion Email/Password
- Connexion Google OAuth
- Authentification JWT backend
- Authentification locale (pour développement)

### 📅 Gestion des Programmes
- CRUD complet (Créer, Lire, Modifier, Supprimer)
- Formulaire moderne et intuitif avec menu déroulant pour catégories
- Validation automatique
- Duplication de programmes
- Multi-jours de diffusion
- **Sauvegarde robuste** :
  - Enregistrement automatique dans le backend V3
  - Conversion automatique des formats de données
  - Gestion des erreurs Firebase (valeurs undefined)
  - Synchronisation locale et cloud

### 🎨 Gestion des Catégories
- **35+ catégories par défaut** :
  - 20 catégories religieuses musulmanes (Coran, Hadith, Fiqh, Tafsir, Sira, Aqida, Dhikr, Du'a, Fatwa, etc.)
  - 15 catégories généralistes (Information, Divertissement, Culture, Sport, Éducation, etc.)
- **Gestion personnalisée** :
  - Ajout de catégories personnalisées avec nom, couleur et description
  - Suppression de catégories personnalisées
  - Menu déroulant organisé par groupes (Religieuses, Généralistes, Personnalisées)
- **Codes couleur** : Chaque catégorie a un code couleur unique visible dans l'interface
- **Sauvegarde automatique** : Les couleurs sont sauvegardées automatiquement

### 📊 Visualisation
- **Vue Semaine** : Grille horaire moderne (5h-24h)
  - Surbrillance intelligente : Jour et heures surlignés lors de la navigation
  - Verrouillage de surbrillance : Double-clic pour maintenir la surbrillance
  - Navigation fluide avec indicateurs visuels
- **Vue Jour** : Détail chronologique par jour
- **Dashboard** : Statistiques et analyses complètes

### ⚠️ Détection de Conflits
- Algorithme automatique
- Indicateurs visuels (badges rouges)
- Analyse par jour

### 📤 Export Multi-Formats
- **PDF** : Format professionnel avec couleurs
- **CSV** : Compatible Excel/Google Sheets
- **JSON** : Backup/Import de données

### ☁️ Synchronisation
- Firebase Firestore (temps réel)
  - Nettoyage automatique des valeurs undefined
  - Gestion robuste des erreurs
- Stockage JSON local (backup)
- Multi-utilisateurs
- Synchronisation bidirectionnelle

### ⌨️ Raccourcis Clavier
- `Ctrl/Cmd + N` : Ajouter programme
- `Ctrl/Cmd + K` : Rechercher
- `Ctrl/Cmd + E` : Exporter PDF
- `Ctrl/Cmd + S` : Sauvegarder cloud
- `Ctrl/Cmd + B` : Basculer thème
- `Ctrl/Cmd + V` : Changer de vue
- `?` : Aide des raccourcis

---

## 🏗️ Architecture

### Vue d'Ensemble

L'application suit une architecture **client-serveur** avec séparation claire entre le frontend (React) et le backend (Express.js), avec support de Firebase pour la synchronisation en temps réel.

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + TypeScript)            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Composants  │  │    Hooks     │  │   Services   │      │
│  │   Modernes   │→ │  Personnels  │→ │  Firebase    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         ↓                  ↓                  ↓              │
│  ┌──────────────────────────────────────────────────┐      │
│  │         State Management (React Hooks)            │      │
│  └──────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP/REST API
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Express.js)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Routes     │→ │  Middleware  │→ │    Store     │      │
│  │   API V2/V3 │  │  Auth (JWT)  │  │   JSON/V3    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         ↓                  ↓                  ↓              │
│  ┌──────────────────────────────────────────────────┐      │
│  │         Data Layer (JSON Files / Firebase)       │      │
│  └──────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Stack Technique

**Frontend :**
- **Framework** : React 18.2 + TypeScript 5.5
- **Build Tool** : Vite 7.1 (HMR, optimisations)
- **Styling** : Tailwind CSS 3.4 (dark mode, responsive)
- **UI Components** : Bibliothèque personnalisée (Button, Card, Modal, etc.)
- **Icons** : Lucide React
- **State Management** : React Hooks (useState, useMemo, useEffect)
- **Routing** : Navigation interne par vues (Semaine, Jour, Dashboard, etc.)
- **Cloud Sync** : Firebase 12.3 (Auth + Firestore)
- **Export** : jsPDF 3.0 + html2canvas 1.4
- **HTTP Client** : Axios

**Backend :**
- **Framework** : Express.js 4.19
- **Runtime** : Node.js 18+
- **Authentication** : JWT 9.0 (JSON Web Tokens)
- **CORS** : CORS 2.8 (Cross-Origin Resource Sharing)
- **Logging** : Morgan 1.10
- **Configuration** : dotenv 16.4
- **Storage** : JSON files (local) + Firebase Firestore (cloud)
- **Notifications** : Telegram Bot API (optionnel)

### Architecture en Couches

#### 1. **Couche Présentation (Frontend)**

```
frontend/src/
├── components/          # Composants React principaux
│   ├── AppModernV3.tsx  # Application principale V3
│   ├── WeekAgendaModern.tsx  # Vue semaine avec grille
│   ├── ProgramFormModern.tsx # Formulaire de programme
│   ├── Dashboard.tsx   # Tableau de bord statistiques
│   ├── GridSelector.tsx # Sélecteur de grilles
│   ├── CoordinationHub.tsx # Hub de coordination
│   ├── BroadcastReportView.tsx # Rapports de diffusion
│   └── ui/              # Composants UI réutilisables
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Modal.tsx
│       ├── Input.tsx
│       └── ...
├── hooks/               # Hooks React personnalisés
│   ├── useAuth.ts       # Gestion authentification
│   └── useKeyboardShortcuts.ts # Raccourcis clavier
├── lib/                 # Utilitaires et helpers
│   ├── utils.ts         # Fonctions utilitaires
│   └── export.ts        # Export PDF/CSV/JSON
├── legacy/              # Composants legacy (compatibilité)
│   ├── lib/             # Bibliothèques legacy
│   │   ├── firebase.js  # Firebase legacy
│   │   ├── storage.js  # Stockage local
│   │   ├── pdf.js       # Export PDF
│   │   └── ...
│   └── ...
└── firebase.ts          # Service Firebase moderne
```

#### 2. **Couche API (Backend)**

```
backend/src/
├── server.js            # Point d'entrée Express
├── api.js               # Routes API V2 (compatibilité)
├── api-v3.js            # Routes API V3 (nouvelle version)
├── auth.js              # Middleware JWT V2
├── auth-v3.js           # Middleware JWT V3 + RBAC
├── store.js             # Store JSON V2
├── store-v3.js         # Store JSON V3 (grilles, programmes, etc.)
├── models.js            # Modèles de données V3
├── telegram-notifier.js # Service notifications Telegram
└── import-*.js          # Scripts d'import
```

#### 3. **Couche Données**

```
backend/data/
└── v3/                  # Données V3 (JSON)
    ├── grids.json       # Grilles de programmes
    ├── programs.json    # Programmes
    ├── incidents.json   # Incidents techniques
    ├── deviations.json  # Écarts de diffusion
    ├── adlogs.json      # Logs publicitaires
    ├── shiftlogs.json   # Journaux de bord
    ├── users.json       # Utilisateurs
    └── notification-rules.json # Règles Telegram
```

### Flux de Données

#### Création d'un Programme

```
1. Utilisateur remplit le formulaire (ProgramFormModern)
   ↓
2. Validation côté client
   ↓
3. Conversion des données (format frontend → format backend)
   ↓
4. Appel API POST /api/v3/grids/:gridId/programs
   ↓
5. Backend valide et sauvegarde (store-v3.js)
   ↓
6. Réponse avec programme créé
   ↓
7. Mise à jour état local React
   ↓
8. Synchronisation Firebase (optionnel)
   ↓
9. Notification Telegram (si configuré)
```

#### Synchronisation Firebase

```
Frontend (saveProgramsToCloud)
   ↓
Nettoyage des valeurs undefined
   ↓
Firebase Firestore (writeBatch)
   ↓
Stockage cloud + temps réel
   ↓
onGlobalGrilleChange (listeners)
   ↓
Mise à jour automatique tous les clients
```

### Gestion d'État

#### Frontend (React Hooks)

- **État Local** : `useState` pour chaque composant
- **État Global** : Props drilling + Context (si nécessaire)
- **Cache** : `useMemo` pour calculs coûteux
- **Effets** : `useEffect` pour synchronisation et side effects
- **Stockage Persistant** : localStorage via `storage.js`

#### Backend (Stateless)

- **Sessions** : JWT tokens (pas de session serveur)
- **Données** : JSON files (backend/data/v3/)
- **Cache** : Pas de cache (lecture directe depuis fichiers)

### Sécurité

#### Authentification

```
1. Firebase Auth (frontend)
   ↓
2. Token Firebase → Backend
   ↓
3. Backend vérifie token + génère JWT
   ↓
4. JWT utilisé pour requêtes suivantes
```

#### Autorisation (RBAC)

- **ADMIN** : Accès complet
- **PROGRAMMER** : Gestion grilles et programmes
- **PRODUCTION** : Gestion statuts et journaux
- **VIEWER** : Lecture seule

### Patterns Utilisés

- **Component-Based Architecture** : Composants React réutilisables
- **Separation of Concerns** : Frontend/Backend/Data séparés
- **RESTful API** : Endpoints REST standardisés
- **JWT Authentication** : Tokens stateless
- **Repository Pattern** : Store abstrait (store-v3.js)
- **Observer Pattern** : Firebase listeners temps réel
- **Factory Pattern** : Création de composants UI

---

## 📁 Structure du Projet

```
GrilleTV_Pro_Full_Design_V4/
├── backend/                    # API Express.js
│   ├── src/
│   │   ├── server.js          # Point d'entrée Express
│   │   ├── api.js             # Routes API V2 (compatibilité)
│   │   ├── api-v3.js          # Routes API V3 (nouvelle version)
│   │   ├── auth.js            # Middleware JWT V2
│   │   ├── auth-v3.js         # Middleware JWT V3 + RBAC
│   │   ├── store.js           # Store JSON V2
│   │   ├── store-v3.js        # Store JSON V3
│   │   ├── models.js          # Modèles de données V3
│   │   ├── telegram-notifier.js # Service notifications
│   │   └── import-*.js        # Scripts d'import
│   ├── data/
│   │   └── v3/                # Données JSON V3
│   │       ├── grids.json
│   │       ├── programs.json
│   │       ├── incidents.json
│   │       ├── deviations.json
│   │       ├── adlogs.json
│   │       ├── shiftlogs.json
│   │       ├── users.json
│   │       └── notification-rules.json
│   ├── package.json
│   └── .env                    # Configuration (JWT_SECRET, etc.)
│
├── frontend/                   # Application React
│   ├── src/
│   │   ├── components/         # Composants principaux
│   │   │   ├── AppModernV3.tsx # Application principale V3
│   │   │   ├── WeekAgendaModern.tsx # Vue semaine
│   │   │   ├── ProgramFormModern.tsx # Formulaire programme
│   │   │   ├── Dashboard.tsx   # Tableau de bord
│   │   │   ├── GridSelector.tsx # Sélecteur grilles
│   │   │   ├── CoordinationHub.tsx # Hub coordination
│   │   │   ├── BroadcastReportView.tsx # Rapports
│   │   │   ├── Header.tsx      # En-tête
│   │   │   ├── LegendBar.tsx   # Barre légende
│   │   │   └── ui/             # Composants UI réutilisables
│   │   │       ├── Button.tsx
│   │   │       ├── Card.tsx
│   │   │       ├── Modal.tsx
│   │   │       ├── Input.tsx
│   │   │       ├── Badge.tsx
│   │   │       └── ...
│   │   ├── hooks/              # Hooks React
│   │   │   ├── useAuth.ts      # Authentification
│   │   │   └── useKeyboardShortcuts.ts # Raccourcis
│   │   ├── lib/                # Utilitaires
│   │   │   ├── utils.ts        # Fonctions utilitaires
│   │   │   └── export.ts       # Export PDF/CSV/JSON
│   │   ├── legacy/             # Composants legacy
│   │   │   ├── lib/            # Bibliothèques legacy
│   │   │   │   ├── firebase.js
│   │   │   │   ├── storage.js
│   │   │   │   ├── pdf.js
│   │   │   │   └── ...
│   │   │   └── ...             # Composants V2
│   │   ├── firebase.ts         # Service Firebase moderne
│   │   ├── provider.ts         # Provider Firebase
│   │   ├── main.tsx            # Point d'entrée React
│   │   ├── types.ts            # Types TypeScript
│   │   └── styles.css          # Styles globaux
│   ├── public/                 # Assets statiques
│   ├── dist/                   # Build de production
│   ├── package.json
│   ├── vite.config.ts          # Configuration Vite
│   ├── tailwind.config.js      # Configuration Tailwind
│   └── tsconfig.json           # Configuration TypeScript
│
├── Documentation/              # Fichiers .md
│   ├── README.md               # Ce fichier
│   ├── V3_PLAN.md              # Plan V3
│   ├── V3_IMPLEMENTATION.md    # Implémentation V3
│   └── ...                     # Autres docs
│
├── package.json                # Scripts racine
├── start-v3.sh                 # Script de démarrage
└── build.sh                    # Script de build
```

### Organisation des Composants Frontend

#### Composants Modernes (V3)
- **AppModernV3.tsx** : Application principale avec navigation V3
- **WeekAgendaModern.tsx** : Grille horaire avec surbrillance
- **ProgramFormModern.tsx** : Formulaire avec catégories religieuses
- **Dashboard.tsx** : Statistiques et analyses
- **GridSelector.tsx** : Sélection et gestion de grilles
- **CoordinationHub.tsx** : Communication et coordination
- **BroadcastReportView.tsx** : Rapports de diffusion

#### Composants UI Réutilisables
- **Button** : Boutons avec variantes (primary, outline, ghost)
- **Card** : Cartes avec variantes (elevated, outlined)
- **Modal** : Modales avec overlay
- **Input** : Champs de saisie avec validation
- **Badge** : Badges de statut et catégories
- **Loading** : Indicateurs de chargement

### Organisation du Backend

#### Routes API V3
- **Grilles** : CRUD + publish/archive/import
- **Programmes** : CRUD + changement statut
- **Incidents** : Gestion incidents techniques
- **Écarts** : Gestion écarts de diffusion
- **Publicités** : Gestion logs publicitaires
- **Journaux** : Gestion journaux de bord
- **Notifications** : Règles Telegram

#### Middleware
- **auth-v3.js** : Vérification JWT + RBAC
- **telegram-notifier.js** : Envoi notifications

#### Store
- **store-v3.js** : Abstraction stockage JSON
- **models.js** : Schémas de données V3

---

## 📚 Documentation Technique

### Architecture de Sécurité

#### Module JWT (`backend/src/lib/jwt.ts`)
- Validation stricte du `JWT_SECRET` en production
- Protection contre les secrets faibles ou par défaut
- Fonctions `signToken()` et `verifyToken()` sécurisées
- Gestion des erreurs de token (expiré, invalide)

#### Middleware CORS (`backend/src/middleware/cors.ts`)
- Liste blanche d'origines autorisées
- Blocage de `*` en production
- Configuration via variable d'environnement `ALLOW_ORIGIN`
- Logging des tentatives bloquées

#### Gestionnaire d'Erreurs (`backend/src/middleware/errorHandler.ts`)
- Format de réponse standardisé
- Support Prisma et JWT
- Gestion des erreurs opérationnelles vs internes
- Wrapper `asyncHandler` pour routes async

#### Validation (`backend/src/middleware/validation.ts`)
- Validations complètes pour toutes les routes POST/PUT
- Protection XSS (échappement HTML)
- Messages d'erreur détaillés et standardisés
- Validation des formats (dates, heures, emails)

### Performance

#### Pagination (`backend/src/lib/pagination.ts`)
- Parsing des paramètres de pagination depuis query string
- Création de résultats paginés avec métadonnées
- Calcul du skip pour Prisma
- Support tri (sortBy, sortOrder)

#### Cache Redis (`backend/src/lib/cache.ts`)
- Cache optionnel (fallback automatique si Redis non disponible)
- Invalidation automatique par pattern
- TTL configurable par type de données
- Configuration via variable d'environnement `REDIS_URL`

### Tests

#### Configuration Jest
- TypeScript supporté avec ts-jest
- Setup global configuré
- Mocks pour modules legacy
- Coverage configuré (objectif 60%)

#### Structure des Tests
- **Tests unitaires** : Modules isolés (JWT, Errors, Validation)
- **Tests d'intégration** : Routes API complètes (nécessitent DB)
- **Helpers** : Fonctions utilitaires pour créer données de test
- **Mocks** : Support pour modules legacy (api.js, nanoid, telegram-notifier)

---

## 🔌 API Endpoints

### API V2 (Compatibilité)

#### Catégories
- `GET /api/categories` - Liste toutes les catégories
- `POST /api/categories` - Crée une catégorie (auth)
- `PUT /api/categories/:id` - Modifie une catégorie (auth)
- `DELETE /api/categories/:id` - Supprime une catégorie (auth)
- `POST /api/categories:import` - Import en masse

#### Programmes
- `GET /api/programs` - Liste tous les programmes
- `POST /api/programs` - Crée un programme (auth)
- `PUT /api/programs/:id` - Modifie un programme (auth)
- `DELETE /api/programs/:id` - Supprime un programme (auth)
- `POST /api/programs:import` - Import en masse

#### Santé
- `GET /api/health` - Vérification de l'état

### API V3 (Nouvelle Version)

#### Authentification
- `POST /api/v3/auth/login` - Obtenir un JWT depuis Firebase Auth

#### Grilles
- `GET /api/v3/grids` - Liste toutes les grilles
- `GET /api/v3/grids/:id` - Détails d'une grille
- `POST /api/v3/grids` - Créer une grille (ADMIN, PROGRAMMER)
- `PUT /api/v3/grids/:id` - Modifier une grille (ADMIN, PROGRAMMER)
- `POST /api/v3/grids/:id/publish` - Publier une grille
- `POST /api/v3/grids/:id/archive` - Archiver une grille
- `POST /api/v3/grids/import` - Importer une grille depuis JSON

#### Programmes V3
- `GET /api/v3/grids/:gridId/programs` - Programmes d'une grille
- `POST /api/v3/grids/:gridId/programs` - Créer un programme
- `PUT /api/v3/programs/:id` - Modifier un programme
- `POST /api/v3/programs/:id/status` - Changer le statut opérationnel
- `DELETE /api/v3/programs/:id` - Supprimer un programme

#### Incidents
- `GET /api/v3/grids/:gridId/incidents` - Incidents d'une grille
- `POST /api/v3/incidents` - Créer un incident
- `PUT /api/v3/incidents/:id` - Modifier un incident

#### Écarts
- `GET /api/v3/grids/:gridId/deviations` - Écarts d'une grille
- `POST /api/v3/deviations` - Créer un écart

#### Publicités
- `GET /api/v3/grids/:gridId/ads` - Publicités d'une grille
- `POST /api/v3/ads` - Créer une publicité
- `PUT /api/v3/ads/:id` - Modifier une publicité

#### Journal de Bord
- `GET /api/v3/grids/:gridId/shiftlogs` - Journaux de bord
- `POST /api/v3/shiftlogs` - Créer un journal (ADMIN, PRODUCTION)
- `PUT /api/v3/shiftlogs/:id` - Modifier un journal

#### Broadcast
- `GET /api/v3/broadcast/now` - Programme en cours
- `GET /api/v3/broadcast/next` - Programme suivant
- `GET /api/v3/broadcast/today` - Programmes du jour

#### Notifications Telegram
- `GET /api/v3/notifications/rules` - Règles de notification
- `POST /api/v3/notifications/rules` - Créer une règle
- `PUT /api/v3/notifications/rules/:id` - Modifier une règle
- `DELETE /api/v3/notifications/rules/:id` - Supprimer une règle

---

## 🛠️ Technologies

### Frontend
- React 18.2, TypeScript 5.5, Vite 7.1
- Tailwind CSS 3.4, Lucide React
- Firebase 12.3, Zustand 4.5
- jsPDF 3.0, html2canvas 1.4

### Backend
- Express 4.19, Node.js
- JWT 9.0, CORS 2.8
- Morgan 1.10, dotenv 16.4

---

## 🎯 Cas d'Usage

### Pour les Programmateurs
- Création et gestion de grilles hebdomadaires
- Visualisation claire des programmes
- Détection automatique des conflits
- Export PDF pour impression

### Pour les Responsables
- Vue d'ensemble de la programmation
- Statistiques de temps libre
- Dashboard avec analyses
- Gestion des catégories

### Pour les Équipes
- Collaboration en temps réel
- Partage de grilles via Firebase
- Synchronisation automatique
- Accessible depuis n'importe où

---

## 🚀 Installation Détaillée

### Prérequis
- Node.js 18+
- npm ou yarn
- Compte Firebase (optionnel)

### Backend
```bash
cd backend
npm install
# Créer .env avec JWT_SECRET, PORT, ALLOW_ORIGIN
npm run dev
```

### Frontend
```bash
cd frontend
npm install
# Créer .env avec les clés Firebase
npm run dev
```

---

## 📊 Statistiques

- **Composants React** : 25+
- **Endpoints API** : 30+ (V2 + V3)
- **Bibliothèques** : 15+
- **Fichiers TypeScript/JS** : 35+
- **Catégories disponibles** : 35+ (20 religieuses + 15 généralistes + personnalisées)
- **Fonctionnalités principales** : 20+

---

## 🆕 Version 4.1 - Migration Prisma-Only (Décembre 2024)

### ✅ Migration Complète Prisma-Only
- ✅ **Suppression complète de la duplication JSON legacy**
- ✅ **Scripts CLI migrés vers TypeScript + Prisma**
  - `create-local-user.ts` - Création d'utilisateurs locaux
  - `import-grid-v3.ts` - Import de grilles
  - `import-programs-v3.ts` - Import de programmes
  - `reset-and-import-programs.ts` - Réinitialisation et import
- ✅ **Fichiers legacy supprimés** : `api-v3.js`, `auth-v3.js`, `store-v3.js`, `server.js`
- ✅ **Codebase propre** : Prisma uniquement comme source de vérité
- ✅ **Tous les tests passent** : 21 tests unitaires fonctionnels

## 🆕 Nouvelles Fonctionnalités (Décembre 2024)

### ✨ Améliorations Récentes
- ✅ **Catégories religieuses musulmanes** : 20 catégories spécialisées avec codes couleur
- ✅ **Catégories généralistes** : 15 catégories supplémentaires
- ✅ **Gestion des catégories personnalisées** : Ajout/suppression avec interface dédiée
- ✅ **Menu déroulant organisé** : Groupes (Religieuses, Généralistes, Personnalisées)
- ✅ **Surbrillance de navigation** : Jour et heures surlignés lors du survol
- ✅ **Verrouillage de surbrillance** : Double-clic pour maintenir la surbrillance
- ✅ **Corrections Firebase** : Gestion automatique des valeurs undefined
- ✅ **Amélioration de l'enregistrement** : Conversion automatique des formats de données
- ✅ **Interface améliorée** : Aperçu des catégories avec descriptions

### 🔒 Améliorations de Sécurité (Décembre 2024)
- ✅ **Module JWT sécurisé** : Validation stricte du JWT_SECRET, protection contre les secrets faibles
- ✅ **CORS restreint** : Liste blanche d'origines autorisées, blocage de '*' en production
- ✅ **Gestionnaire d'erreurs centralisé** : Format standardisé, support Prisma et JWT
- ✅ **Classes d'erreurs personnalisées** : ValidationError, NotFoundError, UnauthorizedError, etc.

### ✅ Validation Complète (Décembre 2024)
- ✅ **express-validator installé** : Validation complète de toutes les routes POST/PUT
- ✅ **Protection XSS** : Échappement HTML automatique
- ✅ **Messages d'erreur détaillés** : Format standardisé avec détails
- ✅ **Routes protégées** : Grilles, Programmes, Incidents, Écarts, Publicités, Journaux

### 🧪 Tests Automatisés (Décembre 2024)
- ✅ **Jest configuré** : Tests unitaires et d'intégration avec TypeScript
- ✅ **21 tests passent** : Tests JWT (9), Classes d'erreurs (9), Validation (3)
- ✅ **Structure organisée** : Tests unitaires et d'intégration séparés
- ✅ **Mocks créés** : Support pour modules legacy (api.js, nanoid, telegram-notifier)
- ✅ **Scripts NPM** : `npm test`, `npm run test:watch`, `npm run test:coverage`

### ⚡ Performance (Décembre 2024)
- ✅ **Pagination implémentée** : Paramètres page, limit, sortBy, sortOrder
- ✅ **Cache Redis optionnel** : Fallback automatique si Redis non disponible
- ✅ **Invalidation automatique** : Cache invalidé lors des modifications
- ✅ **Routes optimisées** : GET /api/v3/grids et GET /api/v3/grids/:gridId/programs avec pagination et cache

## 🏗️ Architecture Améliorée (Décembre 2024)

### Modules de Sécurité Créés
```
backend/src/
├── lib/
│   ├── jwt.ts              # Module JWT sécurisé avec validation stricte
│   └── errors.ts           # Classes d'erreurs personnalisées
├── middleware/
│   ├── cors.ts             # CORS restreint (liste blanche)
│   ├── errorHandler.ts     # Gestionnaire d'erreurs centralisé
│   └── validation.ts       # Validations complètes (express-validator)
```

### Modules de Performance Créés
```
backend/src/lib/
├── pagination.ts           # Utilitaires de pagination
└── cache.ts                # Cache Redis optionnel
```

### Structure de Tests
```
backend/tests/
├── setup.ts                # Configuration globale Jest
├── helpers/
│   └── test-helpers.ts     # Fonctions utilitaires pour tests
├── mocks/
│   ├── api.js              # Mock pour api.js legacy
│   ├── nanoid.js           # Mock pour nanoid
│   └── telegram-notifier.js # Mock pour telegram-notifier
├── unit/                   # Tests unitaires (21 tests ✅)
│   ├── lib/
│   │   ├── jwt.test.ts
│   │   └── errors.test.ts
│   └── middleware/
│       └── validation.test.ts
└── integration/           # Tests d'intégration (prêts, nécessitent DB)
    └── api/
        ├── auth.test.ts
        └── programs.test.ts
```

## 📊 Résultats des Tests

### Tests Unitaires (21 tests ✅)
- **JWT Module** : 9 tests (génération, vérification, validation secret)
- **Classes d'Erreurs** : 9 tests (toutes les classes testées)
- **Middleware Validation** : 3 tests (gestion et formatage des erreurs)

### Coverage Actuel
- **Statements** : 23% (objectif 60%)
- **Branches** : 6% (objectif 60%)
- **Functions** : 12% (objectif 60%)
- **Lines** : 24% (objectif 60%)

### Commandes de Test
```bash
npm test                    # Tous les tests
npm run test:watch         # Mode watch
npm run test:coverage      # Avec coverage
npm run test:unit          # Tests unitaires uniquement
npm run test:integration   # Tests d'intégration uniquement
```

## 🔮 Améliorations Futures

- [ ] Drag & Drop pour réorganiser
- [ ] Notifications en temps réel
- [ ] Mode hors ligne (PWA)
- [ ] Historique des modifications
- [ ] Templates de grilles
- [ ] Thèmes personnalisables
- [ ] Atteindre 70%+ de coverage de tests
- [ ] Activer les tests d'intégration avec base de données de test
- [ ] Configurer CI/CD pour exécution automatique des tests

---

## 📝 Version

**Version actuelle :** 4.1 (Full Design V4 - Prisma-Only)  
**Dernière mise à jour :** Décembre 2024  
**Développé pour :** Broadcast SN+ / Chaîne religieuse musulmane

### 🆕 Version 4.1 (Décembre 2024)
- ✅ Migration complète Prisma-Only
- ✅ Suppression de la duplication JSON legacy
- ✅ Scripts CLI migrés vers TypeScript + Prisma
- ✅ Codebase propre et maintenable

### 🆕 Version 4.0 (Décembre 2024)
- ✅ Ajout de 35+ catégories (religieuses + généralistes)
- ✅ Système de gestion des catégories personnalisées
- ✅ Surbrillance de navigation améliorée
- ✅ Corrections Firebase et améliorations de robustesse
- ✅ Interface de formulaire améliorée avec menu déroulant
- ✅ **Sécurité renforcée** : Module JWT sécurisé, CORS restreint, gestionnaire d'erreurs centralisé
- ✅ **Validation complète** : express-validator installé, protection XSS, validation de toutes les routes
- ✅ **Tests automatisés** : Jest configuré, 21 tests unitaires fonctionnels
- ✅ **Performance** : Pagination et cache Redis optionnel implémentés

### Versions Disponibles
- **V2.2** : Version stable avec interface modernisée
- **V3.0** : Nouvelle version avec coordination, statuts opérationnels, Telegram, RBAC
- **V4.0** : Sécurité renforcée, validation complète, tests automatisés et performance optimisée
- **V4.1** : Migration complète Prisma-Only, suppression duplication legacy, scripts CLI migrés

---

## 📄 Licence

Propriétaire - Broadcast SN+

---

## 📖 Guide Complet d'Utilisation

### 🚀 Démarrage Rapide

#### 1. Installation et Démarrage

**Backend :**
```bash
cd backend
npm install
# Créer .env avec JWT_SECRET, PORT, ALLOW_ORIGIN
npm run dev
```

**Frontend :**
```bash
cd frontend
npm install
# Créer .env avec les clés Firebase (optionnel)
npm run dev
```

#### 2. Accès à l'Application

- **Frontend :** http://localhost:5173
- **Backend API :** http://localhost:4000
- **API V2 :** http://localhost:4000/api/*
- **API V3 :** http://localhost:4000/api/v3/*
- **Health Check :** http://localhost:4000/api/health

#### 3. Première Connexion

**Option 1 : Authentification Locale**
- Email : `admin@grilletv.local`
- Mot de passe : `admin123`
- Rôle : ADMIN

**Option 2 : Firebase Auth**
- Connexion Email/Password ou Google OAuth
- Nécessite configuration Firebase

### 🔐 Authentification

#### Authentification Locale

Le système supporte l'authentification locale avec email/password stockés localement.

**Créer un utilisateur local :**
```bash
cd backend
node src/create-local-user.js <email> <password> [role] [displayName]
```

**Exemples :**
```bash
# Administrateur
node src/create-local-user.js admin@example.com admin123 ADMIN "Administrateur"

# Programmateur
node src/create-local-user.js programmer@example.com pass123 PROGRAMMER "Programmateur"

# Production
node src/create-local-user.js production@example.com pass123 PRODUCTION "Production"
```

**Rôles disponibles :**
- `ADMIN` : Accès complet
- `PROGRAMMER` : Création/modification de grilles et programmes
- `PRODUCTION` : Gestion des statuts opérationnels, incidents, journal de bord
- `COMMERCIAL` : Gestion des publicités
- `DIRECTION` : Lecture seule, accès aux rapports

**Stockage :** `backend/data/v3/users.json` (mots de passe hashés avec bcrypt)

#### Authentification Firebase

Si Firebase est configuré, l'application essaie d'abord l'authentification locale, puis Firebase.

**Configuration Firebase :**
1. Créer un projet Firebase
2. Activer Authentication (Email/Password, Google)
3. Activer Firestore
4. Ajouter les clés dans `frontend/.env`

### 📦 Import de Grilles

#### Via Script CLI
```bash
# Depuis la racine du projet
cd backend
tsx src/scripts/import-grid-v3.ts programs-ttv-2025-v3.json [--overwrite]
```

#### Via API REST
```bash
curl -X POST http://localhost:4000/api/v3/grids/import \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d @programs-ttv-2025-v3.json
```

#### Format JSON Attendu
```json
{
  "grid": {
    "id": "grid-ttv-2025-weekly",
    "name": "Grille Touba TV 2025",
    "type": "weekly",
    "startDate": "2025-01-01",
    "endDate": "2025-12-31",
    "status": "published"
  },
  "programs": [
    {
      "id": "p-0500-quran",
      "title": "Lecture Saint Coran",
      "type": "PAD",
      "startTime": "05:00",
      "endTime": "06:00",
      "durationMin": 60,
      "days": [0,1,2,3,4,5,6],
      "opStatus": "READY"
    }
  ]
}
```

### 🎯 Navigation V3

L'application V3 propose plusieurs vues :

1. **Grilles** - Sélectionner une grille
2. **Semaine** - Vue hebdomadaire avec opStatus et surbrillance
3. **Jour** - Vue journalière
4. **Coordination** - Hub de communication
5. **Journal** - Journal de bord (Production)
6. **Rapport** - Rapports de diffusion
7. **Paramètres** - Configuration Telegram (Admin)
8. **Statistiques** - Dashboard

### 🔔 Configuration Telegram (Optionnel)

#### 1. Créer un Bot
1. Ouvrir Telegram et chercher `@BotFather`
2. Envoyer `/newbot`
3. Suivre les instructions
4. Copier le token

#### 2. Obtenir le Chat ID
1. Créer un groupe Telegram
2. Ajouter le bot dans le groupe
3. Envoyer un message dans le groupe
4. Visiter : `https://api.telegram.org/bot<TOKEN>/getUpdates`
5. Trouver le `chat.id` dans la réponse

#### 3. Configurer dans l'App
1. Aller dans **Paramètres** (nécessite rôle ADMIN)
2. Cliquer sur **Nouvelle Règle**
3. Sélectionner un événement
4. Entrer le Chat ID
5. Configurer le throttling
6. Activer la règle

#### 4. Variables d'environnement
```env
TELEGRAM_BOT_TOKEN=your_token
TELEGRAM_DEFAULT_CHAT_ID=your_chat_id
```

### 📊 Utilisation des Fonctionnalités

#### Coordination Hub
1. Sélectionner une grille
2. Aller dans **Coordination**
3. Utiliser les onglets :
   - **Messages** : Communication inter-équipes
   - **Incidents** : Signaler et suivre les incidents
   - **Écarts** : Documenter les écarts prévu vs diffusé
   - **Publicités** : Suivre les spots publicitaires
   - **Tâches** : Gérer les tâches assignées

#### Journal de Bord
1. Aller dans **Journal**
2. Cliquer sur **Nouveau Journal de Bord**
3. Remplir :
   - Informations de service
   - Activités effectuées
   - Tâches en attente
   - Notes de passation
   - Signatures

#### Rapports
1. Aller dans **Rapport**
2. Le rapport se génère automatiquement
3. Exporter en PDF ou CSV
4. Consulter :
   - Statistiques de conformité
   - Incidents
   - Écarts
   - Publicités

### 🐛 Dépannage

#### Port déjà utilisé
```bash
# Trouver le processus utilisant le port
lsof -i :4000  # Backend
lsof -i :5173  # Frontend

# Arrêter le processus
kill -9 PID
```

#### Erreurs de dépendances
```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

#### Erreurs de compilation
```bash
# Vérifier les logs dans les terminaux
# Vérifier les erreurs TypeScript
cd frontend && npm run build
```

#### Erreur "Missing token"
- Vérifier que vous êtes connecté
- Vérifier que le token JWT est présent dans localStorage

#### Erreur "Accès refusé"
- Vérifier votre rôle utilisateur
- Contacter un ADMIN pour modifier votre rôle

#### Programmes ne se chargent pas
- Vérifier que `currentGridId` est défini
- Vérifier la connexion au backend
- Vérifier les logs du serveur

#### Telegram ne fonctionne pas
- Vérifier `TELEGRAM_BOT_TOKEN` dans `.env`
- Vérifier que le bot est ajouté dans les groupes
- Vérifier les règles de notification dans l'app

### 🚀 Déploiement VPS

#### Prérequis
- Node.js 18+
- npm 9+
- Accès SSH au VPS

#### Installation
```bash
# 1. Upload du package
scp GrilleTV_Pro_V4_Deployment_*.zip user@vps:/path/to/app

# 2. Décompresser
unzip GrilleTV_Pro_V4_Deployment_*.zip
cd GrilleTV_Pro_V4_Deployment

# 3. Installer les dépendances
cd backend && npm install
cd ../frontend && npm install

# 4. Configurer .env
# Backend: PORT, JWT_SECRET, ALLOW_ORIGIN, TELEGRAM_*
# Frontend: VITE_FIREBASE_*

# 5. Build frontend
cd frontend && npm run build

# 6. Démarrer avec PM2
pm2 start backend/server.js --name grilletv-backend
pm2 start "npm run preview" --name grilletv-frontend --cwd frontend
```

#### Configuration Nginx (optionnel)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:4173;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### ✅ Checklist de Vérification

#### Serveurs
- [ ] Backend actif sur http://localhost:4000
- [ ] Frontend actif sur http://localhost:5173
- [ ] Health check répond correctement
- [ ] API V2 et V3 montées

#### Données
- [ ] Fichiers JSON V3 présents dans `backend/data/v3/`
- [ ] Grilles importées correctement
- [ ] Programmes chargés

#### Authentification
- [ ] Utilisateur local créé
- [ ] Firebase configuré (optionnel)
- [ ] Rôles utilisateurs définis

#### Fonctionnalités
- [ ] Création de programmes fonctionne
- [ ] Modification de programmes fonctionne
- [ ] Suppression de programmes fonctionne
- [ ] Vue semaine avec surbrillance
- [ ] Catégories religieuses et généralistes
- [ ] Gestion des catégories personnalisées
- [ ] Export PDF/CSV/JSON
- [ ] Coordination Hub
- [ ] Journal de bord
- [ ] Rapports

#### Notifications (optionnel)
- [ ] Telegram Bot créé
- [ ] Chat ID obtenu
- [ ] Règles de notification configurées
- [ ] Notifications testées

---

**💡 Astuce :** Commencez par démarrer les serveurs, puis connectez-vous avec l'utilisateur admin local. Importez une grille de test et explorez les fonctionnalités V3.
