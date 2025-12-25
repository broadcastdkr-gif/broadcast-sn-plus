# 🔥 Script pour Nettoyer Firebase - Console du Navigateur

## 📋 Instructions Rapides

### Option 1 : Via Firebase Console (Le Plus Simple) ⭐

1. **Ouvrir Firebase Console**
   - URL : https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore/data

2. **Supprimer les Collections**
   - Cliquez sur chaque collection : `programs`, `grids`, `categories`, `analytics`
   - Cliquez sur les **3 points** (⋮) → **"Supprimer la collection"**
   - Confirmez

**✅ C'est tout ! C'est la méthode la plus simple et fiable.**

---

### Option 2 : Via Console du Navigateur

1. **Ouvrir l'application** dans votre navigateur
   - http://localhost:5173 ou votre URL de production

2. **Ouvrir la Console** (F12)

3. **Copier-coller ce code** :

```javascript
// Script de nettoyage Firebase
(async function() {
  console.log('🔥 Nettoyage Firebase...')
  
  // Utiliser l'instance Firebase déjà chargée
  const firebase = window.firebase || (await import('firebase/app')).default
  const { getFirestore, collection, getDocs, writeBatch, doc } = await import('firebase/firestore')
  
  // Obtenir la configuration depuis les variables d'environnement
  const config = {
    apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || 'AIzaSyB3H29KwyxSeCfBPPOzZXsrR9CAdo530CY',
    authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || 'grilletv-broadcastsnplus.firebaseapp.com',
    projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'grilletv-broadcastsnplus'
  }
  
  // Initialiser Firebase si nécessaire
  let app = firebase.getApps()[0]
  if (!app) {
    app = firebase.initializeApp(config)
  }
  
  const db = getFirestore(app)
  const collections = ['programs', 'grids', 'categories', 'analytics']
  
  for (const colName of collections) {
    try {
      const colRef = collection(db, colName)
      const snapshot = await getDocs(colRef)
      
      if (snapshot.empty) {
        console.log(`✅ ${colName} déjà vide`)
        continue
      }
      
      const batch = writeBatch(db)
      snapshot.docs.forEach(d => batch.delete(doc(db, colName, d.id)))
      await batch.commit()
      
      console.log(`✅ ${colName} nettoyé (${snapshot.size} documents)`)
    } catch (error) {
      console.error(`❌ Erreur ${colName}:`, error.message)
    }
  }
  
  console.log('✅ Firebase nettoyé!')
})()
```

---

## 🎯 Méthode Recommandée : Firebase Console

**Pourquoi ?**
- ✅ Simple et visuel
- ✅ Pas besoin de code
- ✅ Voir exactement ce qui est supprimé
- ✅ Pas de risque d'erreur de script

**Étapes :**
1. Aller sur : https://console.firebase.google.com/project/grilletv-broadcastsnplus/firestore
2. Cliquer sur chaque collection (`programs`, `grids`, etc.)
3. Cliquer sur les 3 points (⋮) → "Supprimer la collection"
4. Confirmer

**C'est tout !** 🎉

---

## ⚠️ Important

- Les collections `users` et données d'authentification ne doivent **PAS** être supprimées
- Seulement : `programs`, `grids`, `categories`, `analytics`
- Après le nettoyage, la nouvelle grille sera automatiquement synchronisée lors de la prochaine sauvegarde

---

**Date** : Décembre 2024

