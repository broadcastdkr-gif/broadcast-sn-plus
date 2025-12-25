# 🔥 Configuration Firebase - GrilleTV Pro V4

## ✅ Configuration Actuelle

### Projet Firebase
- **Project ID**: `grilletv-broadcastsnplus`
- **Auth Domain**: `grilletv-broadcastsnplus.firebaseapp.com`
- **Storage Bucket**: `grilletv-broadcastsnplus.firebasestorage.app`
- **Analytics ID**: `G-QL14D78HZT`

### Variables d'Environnement
Les variables sont configurées dans `frontend/.env` :
```env
VITE_FIREBASE_API_KEY=AIzaSyB3H29KwyxSeCfBPPOzZXsrR9CAdo530CY
VITE_FIREBASE_AUTH_DOMAIN=grilletv-broadcastsnplus.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=grilletv-broadcastsnplus
VITE_FIREBASE_STORAGE_BUCKET=grilletv-broadcastsnplus.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=479964000549
VITE_FIREBASE_APP_ID=1:479964000549:web:526d1c216451b443016acc
VITE_FIREBASE_MEASUREMENT_ID=G-QL14D78HZT
```

---

## 📧 Email Firebase

### Important
Firebase n'utilise **pas un email unique** pour le projet. Avec l'authentification Google :
- Chaque utilisateur se connecte avec **son propre email Google**
- Les emails sont stockés individuellement dans la base de données
- L'email du projet Firebase n'existe pas en tant que tel

### Pour voir les emails des utilisateurs

#### 1. Firebase Console
🌐 https://console.firebase.google.com/project/grilletv-broadcastsnplus/authentication/users

#### 2. Base de données PostgreSQL
```sql
SELECT email, display_name, role, created_at 
FROM "User" 
ORDER BY created_at DESC;
```

#### 3. Dans l'application
- Les emails sont visibles dans le header (affichage de l'utilisateur connecté)
- Stockés dans `localStorage` sous la clé `localUser`

---

## 🎯 Services Firebase Actifs

### ✅ Authentication
- **Google Sign-In** : Activé et fonctionnel
- **Email/Password** : Disponible (fallback)
- **Endpoint Backend** : `/api/v3/auth/firebase-login`

### ✅ Firestore Database
- Collections : `programs`, `categories`, `analytics`
- Synchronisation automatique avec le backend

### ✅ Firebase Analytics
- Measurement ID : `G-QL14D78HZT`
- Initialisation automatique dans le navigateur
- Suivi des événements utilisateur

### ✅ Cloud Storage
- Bucket : `grilletv-broadcastsnplus.firebasestorage.app`
- Disponible pour stocker des fichiers

---

## 🔧 Vérifications dans Firebase Console

### 1. Authentication
🌐 https://console.firebase.google.com/project/grilletv-broadcastsnplus/authentication

- [ ] Google Sign-In activé
- [ ] Email/Password activé (optionnel)
- [ ] Domaines autorisés configurés

### 2. Firestore Database
🌐 https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore

- [ ] Base de données créée
- [ ] Règles de sécurité configurées
- [ ] Collections : `programs`, `categories`, `analytics`

### 3. Analytics
🌐 https://console.firebase.google.com/project/grilletv-broadcastsnplus/analytics

- [ ] Analytics activé
- [ ] Measurement ID : `G-QL14D78HZT`

---

## 🚀 Utilisation

### Connexion Google
1. L'utilisateur clique sur "Se connecter avec Google"
2. Popup Google s'ouvre
3. Firebase retourne un `idToken`
4. Le frontend envoie le token au backend `/api/v3/auth/firebase-login`
5. Le backend crée/récupère l'utilisateur et génère un JWT
6. L'utilisateur est connecté

### Synchronisation Cloud
Les programmes sont automatiquement synchronisés avec Firestore via :
- `saveProgramsToCloud(programs)`
- `loadProgramsFromCloud()`
- `onGlobalGrilleChange(callback)`

---

## 📝 Notes Importantes

1. **Sécurité** : En production, ajouter la vérification du token Firebase avec Firebase Admin SDK côté backend
2. **Analytics** : S'initialise automatiquement uniquement dans le navigateur
3. **Fallback** : Si Firebase n'est pas configuré, l'application utilise l'authentification locale
4. **Variables** : Les variables d'environnement doivent être présentes au build

---

## 🔗 Liens Utiles

- **Console Firebase** : https://console.firebase.google.com/project/grilletv-broadcastsnplus
- **Authentication** : https://console.firebase.google.com/project/grilletv-broadcastsnplus/authentication
- **Firestore** : https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore
- **Analytics** : https://console.firebase.google.com/project/grilletv-broadcastsnplus/analytics

---

**Date de configuration** : $(date)
**Statut** : ✅ Actif et fonctionnel

