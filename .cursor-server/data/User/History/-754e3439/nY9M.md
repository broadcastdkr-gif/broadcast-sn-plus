# 📦 Guide d'Installation - GrilleTV Pro V4

## ✅ Installation Terminée

Votre projet GrilleTV Pro V4 a été installé avec succès !

### 📍 Emplacement du Projet
- **Racine du projet** : `/home/ubuntu/GrilleTV_Pro_V4`
- **Backend** : `/home/ubuntu/GrilleTV_Pro_V4/backend`
- **Frontend** : `/home/ubuntu/GrilleTV_Pro_V4/frontend`

### ✅ Ce qui a été fait

1. ✅ Extraction du fichier zip
2. ✅ Installation des dépendances backend (npm install)
3. ✅ Installation des dépendances frontend (npm install)
4. ✅ Résolution du problème bcrypt (remplacement par bcryptjs)
5. ✅ Création des fichiers de configuration (.env)
6. ✅ Création du schéma Prisma minimal
7. ✅ Génération du client Prisma

### 🚀 Démarrage de l'Application

#### Frontend (Port 5173)
```bash
cd /home/ubuntu/GrilleTV_Pro_V4/frontend
npm run dev
```
Le frontend sera accessible sur : **http://localhost:5173**

#### Backend (Port 4000)
```bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
npm run dev
```
Le backend sera accessible sur : **http://localhost:4000**

⚠️ **Note importante** : Le backend nécessite une base de données PostgreSQL pour fonctionner complètement.

### 🔧 Configuration Requise

#### 1. Base de Données PostgreSQL

Le projet utilise Prisma avec PostgreSQL. Vous devez :

1. **Installer PostgreSQL** (si pas déjà installé) :
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
```

2. **Créer la base de données** :
```bash
sudo -u postgres psql
CREATE DATABASE grilletv;
CREATE USER grilletv_user WITH PASSWORD 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON DATABASE grilletv TO grilletv_user;
\q
```

3. **Mettre à jour le fichier `.env` du backend** :
```bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
nano .env
```

Modifier la ligne :
```
DATABASE_URL=postgresql://grilletv_user:votre_mot_de_passe@localhost:5432/grilletv
```

4. **Exécuter les migrations Prisma** :
```bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
npx prisma migrate dev --name init
```

5. **Initialiser les permissions RBAC** :
```bash
npm run prisma:init
```

#### 2. Configuration Firebase (Optionnel)

Si vous souhaitez utiliser Firebase pour la synchronisation :

1. Créer un projet Firebase sur https://console.firebase.google.com
2. Activer Authentication (Email/Password, Google)
3. Activer Firestore
4. Ajouter les clés dans `/home/ubuntu/GrilleTV_Pro_V4/frontend/.env` :
```
VITE_FIREBASE_API_KEY=votre_api_key
VITE_FIREBASE_AUTH_DOMAIN=votre_auth_domain
VITE_FIREBASE_PROJECT_ID=votre_project_id
VITE_FIREBASE_STORAGE_BUCKET=votre_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=votre_messaging_sender_id
VITE_FIREBASE_APP_ID=votre_app_id
```

#### 3. Configuration Telegram (Optionnel)

Pour les notifications Telegram :

1. Créer un bot avec @BotFather sur Telegram
2. Obtenir le Chat ID
3. Ajouter dans `/home/ubuntu/GrilleTV_Pro_V4/backend/.env` :
```
TELEGRAM_BOT_TOKEN=votre_token
TELEGRAM_DEFAULT_CHAT_ID=votre_chat_id
```

### 📝 Fichiers de Configuration

- **Backend** : `/home/ubuntu/GrilleTV_Pro_V4/backend/.env`
- **Frontend** : `/home/ubuntu/GrilleTV_Pro_V4/frontend/.env`
- **Prisma Schema** : `/home/ubuntu/GrilleTV_Pro_V4/backend/prisma/schema.prisma`

### 🔐 Authentification

Par défaut, le projet supporte l'authentification locale. Pour créer un utilisateur :

```bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
npm run tsx src/scripts/create-local-user.ts email@example.com motdepasse ADMIN "Nom Utilisateur"
```

**Rôles disponibles** :
- `ADMIN` : Accès complet
- `PROGRAMMER` : Gestion grilles et programmes
- `PRODUCTION` : Gestion statuts et journaux
- `COMMERCIAL` : Gestion publicités
- `DIRECTION` : Lecture seule
- `VIEWER` : Lecture seule

### 📚 Documentation

- **README principal** : `/home/ubuntu/GrilleTV_Pro_V4/README.md`
- **Guide de déploiement** : `/home/ubuntu/GrilleTV_Pro_V4/README_DEPLOYMENT.md`

### 🐛 Dépannage

#### Backend ne démarre pas
- Vérifier que PostgreSQL est installé et démarré
- Vérifier la DATABASE_URL dans `.env`
- Exécuter `npx prisma migrate dev` pour créer les tables

#### Frontend ne se connecte pas au backend
- Vérifier que le backend est démarré sur le port 4000
- Vérifier la configuration CORS dans le backend

#### Erreurs Prisma
- Vérifier que le client Prisma est généré : `npx prisma generate`
- Vérifier que les migrations sont à jour : `npx prisma migrate dev`

### 🎯 Prochaines Étapes

1. ✅ Configurer PostgreSQL
2. ✅ Exécuter les migrations Prisma
3. ✅ Créer un utilisateur admin
4. ✅ Démarrer le backend et le frontend
5. ✅ Accéder à l'application sur http://localhost:5173

### 📞 Support

Consultez la documentation dans le dossier `docs/` pour plus d'informations.

---

**Installation effectuée le** : $(date)
**Version** : GrilleTV Pro V4

