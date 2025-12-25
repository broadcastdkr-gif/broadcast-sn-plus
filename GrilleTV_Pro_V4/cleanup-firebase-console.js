/**
 * Script à copier-coller dans la Console du Navigateur (F12)
 * 
 * Instructions:
 * 1. Ouvrir l'application dans le navigateur
 * 2. Appuyer sur F12 pour ouvrir la console
 * 3. Copier-coller ce code entier
 * 4. Appuyer sur Entrée
 */

(async function cleanupFirebase() {
  try {
    console.log('🔥 Début du nettoyage Firebase...\n')
    
    // Importer Firebase (déjà chargé dans l'application)
    const { getFirestore, collection, getDocs, writeBatch, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js')
    
    // Obtenir l'instance Firestore (déjà initialisée)
    // Note: Vous devrez peut-être adapter selon votre configuration
    const db = window.firebase?.firestore?.() || getFirestore()
    
    const collections = ['programs', 'grids', 'categories', 'analytics']
    
    for (const colName of collections) {
      try {
        console.log(`📋 Traitement: ${colName}...`)
        
        const colRef = collection(db, colName)
        const snapshot = await getDocs(colRef)
        
        if (snapshot.empty) {
          console.log(`   ✅ ${colName} déjà vide\n`)
          continue
        }
        
        console.log(`   📊 ${snapshot.size} document(s) trouvé(s)`)
        
        // Supprimer par batch
        const batch = writeBatch(db)
        snapshot.docs.forEach(d => {
          batch.delete(doc(db, colName, d.id))
        })
        
        await batch.commit()
        console.log(`   ✅ ${colName} nettoyé (${snapshot.size} documents supprimés)\n`)
      } catch (error) {
        console.error(`   ❌ Erreur ${colName}:`, error.message)
      }
    }
    
    console.log('✅ Firebase nettoyé avec succès!')
    console.log('💡 Rechargez la page pour voir la nouvelle grille.')
  } catch (error) {
    console.error('❌ Erreur:', error.message)
    console.log('\n💡 Alternative: Utilisez Firebase Console (méthode manuelle)')
  }
})()
