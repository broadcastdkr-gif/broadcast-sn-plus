# 🔍 Diagnostic Firebase - Problème de Sauvegarde

## ✅ Corrections Appliquées

J'ai amélioré le code pour mieux gérer les erreurs Firebase :

1. **Gestion d'erreur dans `saveProgramsToCloud`** :
   - Vérification de l'authentification utilisateur
   - Logs détaillés pour le débogage
   - Retour d'un objet avec le statut de la sauvegarde

2. **Gestion d'erreur dans `loadProgramsFromCloud`** :
   - Vérification de l'authentification utilisateur
   - Logs détaillés pour le débogage
   - Gestion des erreurs silencieuse

3. **Fonction helper `saveToCloud`** :
   - Gestion d'erreur cohérente dans tous les appels
   - Messages d'erreur appropriés pour l'utilisateur

## 🔎 Comment Diagnostiquer le Problème

### 1. Ouvrir la Console du Navigateur

Ouvrez les outils de développement (F12) et allez dans l'onglet **Console**.

### 2. Vérifier les Messages

Lorsque vous essayez de sauvegarder, vous devriez voir des messages comme :

- ✅ `💾 Sauvegarde de X programme(s) dans Firebase...`
- ✅ `✅ X programme(s) sauvegardé(s) dans Firebase avec succès`
- ⚠️ `⚠️ Utilisateur non authentifié - sauvegarde Firebase ignorée`
- ⚠️ `⚠️ Firebase non configuré - sauvegarde ignorée`
- ❌ `❌ Erreur lors de la sauvegarde Firebase: [détails]`

### 3. Vérifier l'Authentification

Dans la console, tapez :
```javascript
// Vérifier si Firebase est initialisé
console.log('Firebase config:', {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ? '✅ Configuré' : '❌ Manquant',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ? '✅ Configuré' : '❌ Manquant'
})

// Vérifier l'utilisateur authentifié
import { getAuth } from 'firebase/auth'
const auth = getAuth()
console.log('Utilisateur:', auth.currentUser ? '✅ Connecté' : '❌ Non connecté')
```

### 4. Vérifier les Règles de Sécurité Firestore

Les règles de sécurité Firestore peuvent bloquer les écritures. Vérifiez dans la [Console Firebase](https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore/rules) :

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Permettre la lecture/écriture si l'utilisateur est authentifié
    match /programs/{document} {
      allow read, write: if request.auth != null;
    }
    
    // Ou pour permettre à tous (développement uniquement)
    // match /{document=**} {
    //   allow read, write: if true;
    // }
  }
}
```

### 5. Tester la Sauvegarde Manuellement

Dans la console du navigateur :
```javascript
// Importer la fonction
import { saveProgramsToCloud } from './src/legacy/lib/firebase.js'

// Tester avec un programme simple
const testProgram = {
  id: 'test-' + Date.now(),
  title: 'Test Programme',
  category: 'GENERAL',
  start: '09:00',
  end: '10:00',
  duration: 60,
  days: ['Lundi']
}

// Sauvegarder
const result = await saveProgramsToCloud([testProgram])
console.log('Résultat:', result)
```

## 🛠️ Solutions Possibles

### Problème 1 : Utilisateur Non Authentifié

**Symptôme** : Message `⚠️ Utilisateur non authentifié`

**Solution** :
1. Connectez-vous via le bouton de connexion dans l'application
2. Vérifiez que vous êtes bien connecté (icône utilisateur en haut à droite)
3. Si vous utilisez Google OAuth, acceptez les permissions

### Problème 2 : Règles de Sécurité Firestore

**Symptôme** : Erreur `PERMISSION_DENIED` dans la console

**Solution** :
1. Allez dans [Firebase Console](https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore/rules)
2. Vérifiez que les règles permettent l'écriture pour les utilisateurs authentifiés
3. Si nécessaire, mettez à jour les règles (voir section 4 ci-dessus)

### Problème 3 : Configuration Firebase Manquante

**Symptôme** : Message `⚠️ Firebase non configuré`

**Solution** :
1. Vérifiez que le fichier `.env` existe dans `frontend/`
2. Vérifiez que toutes les variables `VITE_FIREBASE_*` sont définies
3. Redémarrez le serveur de développement après modification du `.env`

### Problème 4 : Erreur Réseau

**Symptôme** : Erreur de connexion ou timeout

**Solution** :
1. Vérifiez votre connexion Internet
2. Vérifiez que Firebase n'est pas bloqué par un pare-feu
3. Vérifiez les CORS dans Firebase Console

## 📊 Vérification Rapide

Exécutez ce script dans la console du navigateur pour un diagnostic complet :

```javascript
(async function diagnosticFirebase() {
  console.log('🔍 Diagnostic Firebase...\n')
  
  // 1. Vérifier la configuration
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN
  }
  
  console.log('1. Configuration:')
  console.log('   API Key:', config.apiKey ? '✅' : '❌')
  console.log('   Project ID:', config.projectId ? '✅' : '❌')
  console.log('   Auth Domain:', config.authDomain ? '✅' : '❌')
  
  // 2. Vérifier l'authentification
  try {
    const { getAuth } = await import('firebase/auth')
    const auth = getAuth()
    console.log('\n2. Authentification:')
    console.log('   Utilisateur:', auth.currentUser ? `✅ ${auth.currentUser.email}` : '❌ Non connecté')
  } catch (e) {
    console.log('\n2. Authentification: ❌ Erreur', e.message)
  }
  
  // 3. Tester la connexion Firestore
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore')
    const { ensureApp } = await import('./src/legacy/lib/firebase.js')
    const { db } = ensureApp()
    const snap = await getDocs(collection(db, 'programs'))
    console.log('\n3. Connexion Firestore:')
    console.log('   Statut: ✅ Connecté')
    console.log('   Programmes existants:', snap.docs.length)
  } catch (e) {
    console.log('\n3. Connexion Firestore: ❌ Erreur', e.message)
    console.log('   Code:', e.code)
  }
  
  console.log('\n✅ Diagnostic terminé')
})()
```

## 📝 Notes

- Les logs détaillés sont maintenant affichés dans la console du navigateur
- Les erreurs sont capturées et affichées à l'utilisateur via des toasts
- La sauvegarde continue de fonctionner localement même si Firebase échoue

