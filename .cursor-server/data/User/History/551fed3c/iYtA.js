/**
 * Script pour nettoyer Firebase Firestore depuis le navigateur
 * 
 * Usage:
 * 1. Ouvrir la console du navigateur (F12)
 * 2. Copier-coller ce script
 * 3. Ou l'exécuter depuis la console Node.js avec les variables d'environnement
 */

import { initializeApp } from 'firebase/app'
import { getFirestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore'

// Configuration Firebase (depuis les variables d'environnement)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

async function cleanupFirebase() {
  try {
    console.log('🔥 Initialisation de Firebase...')
    
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
      throw new Error('Firebase non configuré. Vérifiez les variables d\'environnement.')
    }
    
    const app = initializeApp(firebaseConfig)
    const db = getFirestore(app)
    
    console.log('✅ Firebase initialisé\n')
    console.log('🗑️  Début du nettoyage...\n')
    
    // Collections à nettoyer
    const collections = ['programs', 'grids', 'categories', 'analytics']
    
    for (const collectionName of collections) {
      try {
        console.log(`📋 Traitement de la collection "${collectionName}"...`)
        
        const collectionRef = collection(db, collectionName)
        const snapshot = await getDocs(collectionRef)
        
        if (snapshot.empty) {
          console.log(`   ⏭️  Collection "${collectionName}" déjà vide\n`)
          continue
        }
        
        console.log(`   📊 ${snapshot.size} document(s) trouvé(s)`)
        
        // Supprimer par batch (max 500 documents par batch)
        const batch = writeBatch(db)
        let batchCount = 0
        let totalDeleted = 0
        
        snapshot.docs.forEach((docSnapshot) => {
          batch.delete(doc(db, collectionName, docSnapshot.id))
          batchCount++
          
          // Commit le batch tous les 500 documents
          if (batchCount >= 500) {
            await batch.commit()
            totalDeleted += batchCount
            batchCount = 0
            console.log(`   ✅ ${totalDeleted} document(s) supprimé(s)...`)
          }
        })
        
        // Commit le dernier batch s'il reste des documents
        if (batchCount > 0) {
          await batch.commit()
          totalDeleted += batchCount
        }
        
        console.log(`   ✅ Collection "${collectionName}" nettoyée (${snapshot.size} document(s) supprimé(s))\n`)
      } catch (error) {
        console.error(`   ❌ Erreur lors du nettoyage de "${collectionName}":`, error.message)
      }
    }
    
    console.log('✅ Firebase Firestore nettoyé avec succès!')
    console.log('\n💡 Vous pouvez maintenant recharger l\'application pour voir la nouvelle grille.')
    
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage Firebase:', error.message)
    console.error('\n💡 Solutions possibles:')
    console.error('   1. Vérifiez que Firebase est configuré dans frontend/.env')
    console.error('   2. Vérifiez que vous êtes authentifié dans Firebase')
    console.error('   3. Utilisez la méthode manuelle via Firebase Console')
  }
}

// Exporter pour utilisation dans le navigateur
if (typeof window !== 'undefined') {
  window.cleanupFirebase = cleanupFirebase
  console.log('💡 Fonction cleanupFirebase() disponible. Appelez-la avec: cleanupFirebase()')
}

export default cleanupFirebase

