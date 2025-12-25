# 🚀 Guide de Déploiement Production - GrilleTV Pro V4

## 📋 Prérequis

- ✅ Node.js 18+ installé
- ✅ PostgreSQL configuré et accessible
- ✅ Variables d'environnement configurées
- ✅ Accès au VPS avec Nginx
- ✅ Certificat SSL configuré

---

## 🔧 Étape 1 : Configuration Backend

### 1.1 Variables d'environnement Backend

Dans `backend/.env` :

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/grilletv"

# JWT
JWT_SECRET="votre-secret-jwt-tres-securise"
JWT_EXPIRES_IN="7d"

# Server
PORT=4000
NODE_ENV=production

# CORS (ajuster selon votre domaine)
CORS_ORIGIN=https://votre-domaine.com
```

### 1.2 Migration Prisma

```bash
cd backend
npm install
npx prisma migrate deploy
npx prisma generate
```

### 1.3 Build Backend

```bash
cd backend
npm run build
```

---

## 🎨 Étape 2 : Configuration Frontend

### 2.1 Variables d'environnement Frontend

Dans `frontend/.env` :

```bash
# API Backend
VITE_API_BASE_URL=https://votre-domaine.com/api

# Firebase (optionnel mais recommandé pour la synchronisation temps réel)
VITE_FIREBASE_API_KEY=AIzaSyB3H29KwyxSeCfBPPOzZXsrR9CAdo530CY
VITE_FIREBASE_AUTH_DOMAIN=grilletv-broadcastsnplus.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=grilletv-broadcastsnplus
VITE_FIREBASE_STORAGE_BUCKET=grilletv-broadcastsnplus.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=479964000549
VITE_FIREBASE_APP_ID=1:479964000549:web:526d1c216451b443016acc
VITE_FIREBASE_MEASUREMENT_ID=G-QL14D78HZT
```

**Important** : Les variables `VITE_*` sont injectées au moment du build.

### 2.2 Build Frontend

```bash
cd frontend
npm install
npm run build
```

Le build créera un dossier `frontend/dist/` avec les fichiers optimisés.

---

## 🌐 Étape 3 : Configuration Nginx

### 3.1 Configuration Nginx

Créer `/etc/nginx/sites-available/grilletv` :

```nginx
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;
    
    # Redirection HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name votre-domaine.com www.votre-domaine.com;

    # Certificats SSL
    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;
    
    # Configuration SSL moderne
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Root pour le frontend
    root /path/to/GrilleTV_Pro_V4/frontend/dist;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # API Backend (proxy)
    location /api {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Frontend (SPA)
    location /grille {
        try_files $uri $uri/ /grille/index.html;
        
        # Cache pour les assets statiques
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Root redirect vers /grille
    location = / {
        return 301 /grille/;
    }

    # Sécurité
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
```

### 3.2 Activer la configuration

```bash
sudo ln -s /etc/nginx/sites-available/grilletv /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🔥 Étape 4 : Configuration Firebase

### 4.1 Domaines autorisés

Dans [Firebase Console](https://console.firebase.google.com/project/grilletv-broadcastsnplus/settings/general) :

1. Aller dans **Authorized domains**
2. Ajouter votre domaine de production :
   - `votre-domaine.com`
   - `www.votre-domaine.com`

### 4.2 Règles Firestore

Dans [Firebase Console](https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore/rules) :

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Collection programs : lecture/écriture pour utilisateurs authentifiés
    match /programs/{programId} {
      allow read, write: if request.auth != null;
    }
    
    // Collection analytics : lecture/écriture pour utilisateurs authentifiés
    match /analytics/{analyticsId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## 🚀 Étape 5 : Déploiement

### 5.1 Déployer le Backend

```bash
cd backend

# Installer les dépendances
npm install --production

# Build
npm run build

# Démarrer avec PM2 (recommandé)
pm2 start ecosystem.config.js --env production
# ou
pm2 start npm --name "grilletv-backend" -- start
```

### 5.2 Déployer le Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Build de production
npm run build

# Le dossier dist/ est prêt à être servi par Nginx
```

### 5.3 Vérifier le déploiement

```bash
# Vérifier que le backend tourne
curl http://localhost:4000/api/health

# Vérifier Nginx
sudo nginx -t
sudo systemctl status nginx

# Vérifier les logs
sudo tail -f /var/log/nginx/error.log
pm2 logs grilletv-backend
```

---

## ✅ Étape 6 : Vérifications Post-Déploiement

### 6.1 Vérifier l'application

1. Ouvrir `https://votre-domaine.com/grille`
2. Vérifier la console du navigateur (F12)
3. Vérifier les logs :
   - `[Firebase] ENABLED` ou `[Firebase] DISABLED`
   - Aucune erreur critique

### 6.2 Vérifier Firebase

Dans la console du navigateur :

```javascript
// Vérifier l'état Firebase
import { getFirebaseStatus, isFirebaseEnabled } from './lib/firebase'
console.log('Firebase Status:', getFirebaseStatus())
console.log('Firebase Enabled:', isFirebaseEnabled())

// Vérifier l'état de synchronisation
import { getCloudSyncState } from './lib/cloudSync'
console.log('Cloud Sync State:', getCloudSyncState())
```

### 6.3 Tester les fonctionnalités

- [ ] Connexion utilisateur
- [ ] Création de programme
- [ ] Modification de programme
- [ ] Suppression de programme
- [ ] Synchronisation Firebase (si activée)
- [ ] Export PDF
- [ ] Export CSV/JSON

---

## 🔧 Maintenance

### Mise à jour

```bash
# 1. Pull les dernières modifications
git pull origin main

# 2. Backend
cd backend
npm install
npx prisma migrate deploy
npm run build
pm2 restart grilletv-backend

# 3. Frontend
cd frontend
npm install
npm run build
# Nginx servira automatiquement les nouveaux fichiers
```

### Logs

```bash
# Backend
pm2 logs grilletv-backend

# Nginx
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Frontend (dans la console du navigateur)
# Tous les logs sont préfixés [Firebase]
```

---

## 🐛 Troubleshooting

### Problème : Firebase ne fonctionne pas

1. Vérifier les variables d'environnement dans `.env`
2. Vérifier les domaines autorisés dans Firebase Console
3. Vérifier les règles Firestore
4. Vérifier la console du navigateur pour les erreurs

### Problème : API backend inaccessible

1. Vérifier que le backend tourne : `pm2 list`
2. Vérifier les logs : `pm2 logs grilletv-backend`
3. Vérifier la configuration Nginx proxy
4. Vérifier les CORS dans le backend

### Problème : 404 sur les routes React

1. Vérifier que `try_files` est configuré dans Nginx
2. Vérifier que `base: '/grille/'` est correct dans `vite.config.ts`
3. Vérifier que les fichiers sont dans `frontend/dist/`

---

## 📊 Checklist Déploiement

- [ ] Variables d'environnement backend configurées
- [ ] Variables d'environnement frontend configurées
- [ ] Prisma migrations appliquées
- [ ] Backend buildé et démarré
- [ ] Frontend buildé
- [ ] Nginx configuré et actif
- [ ] SSL configuré
- [ ] Domaines Firebase autorisés
- [ ] Règles Firestore configurées
- [ ] Application accessible via HTTPS
- [ ] Firebase fonctionne (si activé)
- [ ] Toutes les fonctionnalités testées

---

## 🎯 Résultat

Une fois toutes les étapes complétées, votre application sera accessible à :
- `https://votre-domaine.com/grille`

L'application est maintenant en production avec :
- ✅ PostgreSQL comme source de vérité
- ✅ Firebase pour la synchronisation temps réel (optionnel)
- ✅ Architecture robuste et production-ready
- ✅ Gestion d'erreur complète
- ✅ Logs explicites pour le debugging

**Bonne production !** 🚀

