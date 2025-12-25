# 🔥 Guide Firebase Production - GrilleTV Pro V4

## 📋 Vue d'ensemble

Ce guide explique le rôle exact de Firebase dans GrilleTV Pro V4 et comment le configurer correctement pour la production.

### Rôle de Firebase dans GrilleTV Pro

Firebase est utilisé **UNIQUEMENT** pour :
- ✅ **Synchronisation temps réel** entre utilisateurs
- ✅ **Collaboration multi-utilisateurs** (voir les modifications en direct)
- ✅ **Authentification** (optionnel, peut utiliser l'auth backend)

**PostgreSQL reste la source de vérité principale** - Firebase est un cache de synchronisation.

### Architecture

```
┌─────────────────┐
│   PostgreSQL    │ ← Source de vérité (backend)
│   (Backend)     │
└────────┬────────┘
         │
         │ API REST
         │
┌────────▼────────┐
│  React Frontend │
└────────┬────────┘
         │
         ├──► PostgreSQL (lecture/écriture principale)
         │
         └──► Firebase Firestore (synchronisation temps réel)
```

## 🔧 Configuration

### 1. Variables d'environnement requises

Dans `frontend/.env` :

```bash
# Variables REQUISES pour Firebase
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef

# Variable OPTIONNELLE
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

### 2. Vérification de la configuration

Le système vérifie automatiquement que **TOUTES** les variables requises sont présentes au démarrage :

- ✅ **Firebase ENABLED** : Toutes les variables sont présentes
- ⚠️ **Firebase DISABLED** : Variables manquantes (l'application fonctionne sans Firebase)

Les logs apparaissent dans la console du navigateur :
```
[Firebase] ENABLED - Initialisation réussie
```
ou
```
[Firebase] DISABLED - Variables manquantes: VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID
```

## 🛡️ Règles de sécurité Firestore

### Configuration recommandée

Dans [Firebase Console](https://console.firebase.google.com/project/your-project/firestore/rules) :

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

### Erreurs de règles courantes

| Code | Signification | Solution |
|------|---------------|----------|
| `permission-denied` | Règles Firestore bloquent l'accès | Vérifier que `request.auth != null` dans les règles |
| `unauthenticated` | Utilisateur non connecté | Connecter l'utilisateur via Firebase Auth |
| `unavailable` | Réseau indisponible | Vérifier la connexion Internet |

## 🚀 Déploiement VPS

### Checklist de déploiement

#### 1. Variables d'environnement

```bash
# Dans frontend/.env (ou via variables système)
export VITE_FIREBASE_API_KEY="..."
export VITE_FIREBASE_AUTH_DOMAIN="..."
# ... etc
```

#### 2. Build de production

```bash
cd frontend
npm run build
```

Les variables `VITE_*` sont injectées au moment du build.

#### 3. Domaines autorisés Firebase

Dans [Firebase Console](https://console.firebase.google.com/project/your-project/settings/general) :

1. Aller dans **Authorized domains**
2. Ajouter votre domaine de production :
   - `votre-domaine.com`
   - `www.votre-domaine.com`
   - `api.votre-domaine.com` (si nécessaire)

#### 4. Configuration Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name votre-domaine.com;

    # Certificat SSL
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # Headers pour Firebase
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # CORS pour Firebase (si nécessaire)
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Methods 'GET, POST, OPTIONS';
    }
}
```

#### 5. Vérification post-déploiement

1. Ouvrir la console du navigateur (F12)
2. Vérifier les logs Firebase :
   ```
   [Firebase] ENABLED - Initialisation réussie
   ```
3. Tester la synchronisation :
   - Se connecter
   - Créer un programme
   - Vérifier que l'indicateur de synchronisation passe à "Synchronisé"

## 🐛 Erreurs Firebase fréquentes

### 1. `Firebase DISABLED - Variables manquantes`

**Cause** : Variables d'environnement non définies ou vides

**Solution** :
- Vérifier que toutes les variables `VITE_FIREBASE_*` sont dans `.env`
- Redémarrer le serveur de développement après modification
- Pour la production, vérifier que les variables sont injectées au build

### 2. `Utilisateur non authentifié`

**Cause** : L'utilisateur n'est pas connecté via Firebase Auth

**Solution** :
- Se connecter via le bouton de connexion
- Vérifier que Firebase Auth est configuré dans Firebase Console
- Vérifier les domaines autorisés

### 3. `permission-denied` (FIRESTORE_RULES)

**Cause** : Les règles Firestore bloquent l'accès

**Solution** :
- Vérifier les règles dans Firebase Console
- S'assurer que `request.auth != null` est présent
- Tester les règles avec le simulateur Firebase

### 4. `unavailable` ou `deadline-exceeded` (NETWORK_ERROR)

**Cause** : Problème de réseau ou Firebase indisponible

**Solution** :
- Vérifier la connexion Internet
- Vérifier que Firebase n'est pas en maintenance
- L'application continue de fonctionner (PostgreSQL reste disponible)

### 5. Erreur `orderBy` dans onSnapshot

**Cause** : Certains documents n'ont pas le champ `start`

**Solution** : Le code gère automatiquement cette erreur en utilisant une requête simple et un tri manuel.

## 📊 État de synchronisation

L'application expose un état de synchronisation visible dans l'UI :

| État | Signification | Action |
|------|---------------|--------|
| 🟢 **Synchronisé** | Firebase actif et utilisateur connecté | Tout fonctionne |
| ⚪ **Firebase désactivé** | Variables d'environnement manquantes | Configurer Firebase |
| 🟡 **Non connecté** | Firebase configuré mais utilisateur non connecté | Se connecter |
| 🔴 **Erreur de sync** | Erreur lors de la synchronisation | Vérifier les logs |

### Utilisation dans le code

```typescript
import { useCloudSync } from './hooks/useCloudSync'

function MyComponent() {
  const { status, reason, lastSync } = useCloudSync()
  
  if (status === 'enabled') {
    // Synchronisation active
  }
}
```

## 🔍 Debugging en production

### 1. Logs de la console

Tous les logs Firebase sont préfixés avec `[Firebase]` :

```
[Firebase] ENABLED - Initialisation réussie
[Firebase] 💾 Sauvegarde de 5 programme(s) dans Firestore...
[Firebase] ✅ 5 programme(s) sauvegardé(s) avec succès
```

### 2. Diagnostic rapide

Dans la console du navigateur :

```javascript
// Vérifier l'état Firebase
import { getFirebaseStatus, isFirebaseEnabled } from './lib/firebase'
console.log('Status:', getFirebaseStatus())
console.log('Enabled:', isFirebaseEnabled())

// Vérifier l'état de synchronisation
import { getCloudSyncState } from './lib/cloudSync'
console.log('Sync State:', getCloudSyncState())
```

### 3. Vérification Firestore

Dans [Firebase Console](https://console.firebase.google.com/project/your-project/firestore/data) :

1. Vérifier que la collection `programs` existe
2. Vérifier que les documents sont créés/modifiés
3. Vérifier les timestamps `updatedAt`

## ⚠️ Bonnes pratiques

### 1. Firebase ne doit jamais bloquer l'application

- ✅ Toutes les fonctions Firebase retournent des valeurs par défaut en cas d'erreur
- ✅ L'application continue de fonctionner même si Firebase échoue
- ✅ PostgreSQL reste toujours disponible

### 2. Gestion des erreurs

- ✅ Toutes les erreurs sont loggées avec `[Firebase]` en préfixe
- ✅ Les erreurs sont catégorisées (NOT_AUTHENTICATED, FIRESTORE_RULES, etc.)
- ✅ L'état de synchronisation est mis à jour automatiquement

### 3. Performance

- ✅ Utilisation de `batch.write()` pour les écritures multiples
- ✅ `onSnapshot` avec gestion d'erreur pour éviter les crashes
- ✅ Nettoyage des valeurs `undefined` avant écriture Firestore

## 📝 Résumé

- **PostgreSQL** = Source de vérité principale
- **Firebase** = Synchronisation temps réel (optionnel)
- **L'application fonctionne sans Firebase** (fallback silencieux)
- **Tous les logs sont préfixés** `[Firebase]` pour faciliter le debugging
- **L'état de synchronisation est visible** dans l'UI

## 🔗 Liens utiles

- [Firebase Console](https://console.firebase.google.com)
- [Documentation Firestore](https://firebase.google.com/docs/firestore)
- [Règles de sécurité](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Auth](https://firebase.google.com/docs/auth)

