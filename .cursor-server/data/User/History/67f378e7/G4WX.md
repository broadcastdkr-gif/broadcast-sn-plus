# 🏗️ Architecture Firebase - Production Grade

## 📐 Principes Architecturaux

### 1. Source de Vérité
```
PostgreSQL (Prisma) = Source de vérité ABSOLUE
Firebase Firestore = Miroir temps réel (synchronisation uniquement)
```

### 2. Règles Strictes
- ❌ **JAMAIS** de logique métier dans Firebase
- ❌ **JAMAIS** Firebase comme source de vérité
- ✅ **TOUJOURS** PostgreSQL en premier
- ✅ **TOUJOURS** Firebase optionnel et non bloquant

### 3. Gestion d'Erreur
Toute fonction Firebase doit :
1. Vérifier la configuration
2. Vérifier l'authentification
3. Valider les données
4. Utiliser `try/catch`
5. Retourner un statut normalisé
6. Ne jamais bloquer l'application

---

## 🔧 Fonctions Firebase Standardisées

### Type de Retour Normalisé

```typescript
interface FirebaseResult<T = any> {
  success: boolean
  reason?: CloudSyncReason
  data?: T
  count?: number
  error?: string
}

type CloudSyncReason = 
  | 'FIREBASE_DISABLED'      // Variables d'environnement manquantes
  | 'NOT_AUTHENTICATED'      // Utilisateur non connecté
  | 'FIRESTORE_RULES'        // Erreur de permissions Firestore
  | 'NETWORK_ERROR'          // Erreur réseau
  | 'UNKNOWN'                // Erreur inconnue
```

---

## 📋 Fonctions Firebase

### 1. `saveProgramsToCloud(programs: Program[])`

**Rôle** : Synchroniser les programmes vers Firestore (miroir temps réel)

**Vérifications** :
1. ✅ Firebase configuré (`isConfigValid()`)
2. ✅ Utilisateur authentifié (`auth.currentUser`)
3. ✅ Tableau valide (`Array.isArray(programs)`)

**Retour** :
```typescript
{
  success: boolean
  reason?: CloudSyncReason
  count?: number  // Nombre de programmes sauvegardés
}
```

**Comportement** :
- ✅ Ne bloque jamais l'application
- ✅ Log explicite : `[Firebase] 💾 Sauvegarde...`
- ✅ Met à jour `cloudSyncStatus`
- ✅ Retourne `{ success: false, reason: 'FIREBASE_DISABLED' }` si Firebase désactivé

**Important** : Cette fonction ne remplace PAS PostgreSQL, elle synchronise uniquement.

---

### 2. `loadProgramsFromCloud()`

**Rôle** : Charger les programmes depuis Firestore (pour synchronisation initiale)

**Vérifications** :
1. ✅ Firebase configuré
2. ✅ Utilisateur authentifié

**Retour** :
```typescript
Program[]  // Tableau vide si erreur (non bloquant)
```

**Comportement** :
- ✅ Retourne `[]` si Firebase désactivé ou erreur
- ✅ Log explicite : `[Firebase] 📥 Chargement...`
- ✅ Met à jour `cloudSyncStatus`
- ✅ Ne bloque jamais l'application

**Important** : Les données chargées doivent être validées et synchronisées avec PostgreSQL.

---

### 3. `onGlobalGrilleChange(callback: (data: Program[]) => void)`

**Rôle** : Écouter les changements temps réel dans Firestore

**Vérifications** :
1. ✅ Firebase configuré
2. ✅ Utilisateur authentifié

**Retour** :
```typescript
() => void  // Fonction de désabonnement
```

**Comportement** :
- ✅ Protection contre `orderBy` sur champs absents
- ✅ Validation robuste des données reçues
- ✅ Filtrage des documents invalides
- ✅ Callback d'erreur Firestore utilisé
- ✅ Met à jour `cloudSyncState` automatiquement

**Important** : Les données reçues doivent être validées avant d'être utilisées.

---

## 🔒 Sécurité et Robustesse

### Initialisation Firebase

```typescript
// Vérification explicite de TOUTES les variables
const { enabled, missing, config } = checkFirebaseConfig()

if (!enabled) {
  console.warn(`[Firebase] DISABLED - Variables manquantes: ${missing.join(', ')}`)
  // L'application continue de fonctionner normalement
}
```

### Gestion d'Erreur Standardisée

```typescript
try {
  // Opération Firebase
} catch (error) {
  const reason = error.code ? getFirestoreErrorReason(error) : 'UNKNOWN'
  console.error(`[Firebase] ❌ Erreur:`, error)
  updateCloudSyncState('error', reason, error.message)
  return { success: false, reason }
}
```

### Mapping des Erreurs Firestore

```typescript
function getFirestoreErrorReason(error: FirestoreError): CloudSyncReason {
  if (error.code === 'permission-denied') return 'FIRESTORE_RULES'
  if (error.code === 'unauthenticated') return 'NOT_AUTHENTICATED'
  if (error.code === 'unavailable' || error.code === 'deadline-exceeded') return 'NETWORK_ERROR'
  return 'UNKNOWN'
}
```

---

## 🎯 Flux de Données

### Sauvegarde d'un Programme

```
1. Utilisateur modifie un programme
   ↓
2. Sauvegarde dans PostgreSQL (via API backend)
   ✅ Source de vérité mise à jour
   ↓
3. Si succès PostgreSQL → Synchronisation Firebase
   saveProgramsToCloud(programs)
   ↓
4. Firebase met à jour Firestore (miroir)
   ✅ Synchronisation temps réel activée
   ↓
5. Autres utilisateurs reçoivent la mise à jour via onGlobalGrilleChange
```

### Chargement Initial

```
1. Application démarre
   ↓
2. Chargement depuis PostgreSQL (via API backend)
   ✅ Source de vérité chargée
   ↓
3. Si Firebase activé → Chargement depuis Firestore
   loadProgramsFromCloud()
   ↓
4. Fusion des données (PostgreSQL prioritaire)
   ↓
5. Affichage dans l'UI
```

---

## 🚨 Points d'Attention

### ❌ À NE JAMAIS FAIRE

1. **Ne pas utiliser Firebase comme source de vérité**
   ```typescript
   // ❌ MAUVAIS
   const programs = await loadProgramsFromCloud()
   // Utiliser directement sans vérifier PostgreSQL
   
   // ✅ BON
   const programs = await loadFromPostgreSQL() // Source de vérité
   const cloudPrograms = await loadProgramsFromCloud() // Miroir
   // Fusionner avec priorité PostgreSQL
   ```

2. **Ne pas bloquer l'application si Firebase échoue**
   ```typescript
   // ❌ MAUVAIS
   const result = await saveProgramsToCloud(programs)
   if (!result.success) {
     throw new Error('Firebase échoué') // ❌ Bloque l'application
   }
   
   // ✅ BON
   const result = await saveProgramsToCloud(programs)
   if (!result.success) {
     console.warn('[Firebase] Synchronisation échouée, mais application continue')
     // L'application continue normalement
   }
   ```

3. **Ne pas mettre de logique métier dans Firebase**
   ```typescript
   // ❌ MAUVAIS
   async function saveProgram(program) {
     // Validation métier dans Firebase
     if (program.duration > 120) {
       throw new Error('Durée trop longue')
     }
     await saveProgramsToCloud([program])
   }
   
   // ✅ BON
   async function saveProgram(program) {
     // Validation métier dans le backend PostgreSQL
     await api.post('/programs', program) // Validation côté serveur
     // Puis synchronisation Firebase
     await saveProgramsToCloud([program])
   }
   ```

---

## ✅ Checklist Production

### Initialisation
- [x] Vérification explicite de toutes les variables `VITE_FIREBASE_*`
- [x] Logs clairs : `[Firebase] ENABLED` / `[Firebase] DISABLED`
- [x] Pas de double initialisation
- [x] Fallback gracieux si non configuré

### Fonctions Firebase
- [x] `saveProgramsToCloud` : Retour normalisé avec `reason`
- [x] `loadProgramsFromCloud` : Retour tableau vide si erreur
- [x] `onGlobalGrilleChange` : Protection contre erreurs Firestore
- [x] Toutes les fonctions vérifient config + auth
- [x] Toutes les fonctions utilisent `try/catch`
- [x] Toutes les fonctions mettent à jour `cloudSyncStatus`

### Gestion d'Erreur
- [x] Toutes les erreurs sont loggées avec préfixe `[Firebase]`
- [x] Codes d'erreur normalisés (`CloudSyncReason`)
- [x] L'application ne bloque jamais
- [x] Messages utilisateur clairs

### UI
- [x] `CloudSyncIndicator` reflète l'état réel
- [x] Tooltips explicites pour chaque état
- [x] Messages clairs pour l'utilisateur

### Architecture
- [x] PostgreSQL reste la source de vérité
- [x] Firebase = miroir temps réel uniquement
- [x] Aucune logique métier dans Firebase
- [x] Application fonctionne sans Firebase

---

## 📊 État de Synchronisation

L'état est géré de manière centralisée dans `lib/cloudSync.ts` :

| État | Condition | Action |
|------|-----------|--------|
| `enabled` | Firebase configuré + utilisateur connecté | Synchronisation active |
| `disabled` | Variables Firebase manquantes | Firebase désactivé |
| `unauthenticated` | Firebase configuré mais utilisateur non connecté | Se connecter |
| `error` | Erreur lors d'une opération Firebase | Vérifier les logs |

---

## 🎯 Résultat Final

L'architecture respecte strictement les principes :

1. ✅ **PostgreSQL = Source de vérité absolue**
2. ✅ **Firebase = Miroir temps réel uniquement**
3. ✅ **Firebase ne bloque jamais l'application**
4. ✅ **Toutes les fonctions retournent des statuts normalisés**
5. ✅ **Gestion d'erreur complète et explicite**
6. ✅ **UI claire et observable**

L'application est **production-ready** avec une architecture robuste et maintenable.

