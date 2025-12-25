/**
 * Script pour nettoyer Firebase Firestore
 * Supprime toutes les collections liées aux grilles et programmes
 */
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(process.cwd(), '../frontend/.env') });
async function cleanupFirebase() {
    try {
        // Initialiser Firebase Admin SDK si pas déjà fait
        let app;
        if (getApps().length === 0) {
            const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
            if (!serviceAccount) {
                console.log('⚠️  Firebase Service Account non configuré, nettoyage Firebase ignoré');
                console.log('   Pour nettoyer Firebase, configurez FIREBASE_SERVICE_ACCOUNT dans .env');
                return;
            }
            app = initializeApp({
                credential: cert(JSON.parse(serviceAccount))
            });
        }
        else {
            app = getApps()[0];
        }
        const db = getFirestore(app);
        console.log('🔥 Nettoyage de Firebase Firestore...\n');
        // Collections à nettoyer
        const collections = ['programs', 'grids', 'categories', 'analytics'];
        for (const collectionName of collections) {
            try {
                const collectionRef = db.collection(collectionName);
                const snapshot = await collectionRef.get();
                if (snapshot.empty) {
                    console.log(`   ⏭️  Collection "${collectionName}" déjà vide`);
                    continue;
                }
                // Supprimer tous les documents
                const batch = db.batch();
                snapshot.docs.forEach((doc) => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
                console.log(`   ✅ Collection "${collectionName}" nettoyée (${snapshot.size} documents supprimés)`);
            }
            catch (error) {
                console.error(`   ❌ Erreur lors du nettoyage de "${collectionName}": ${error.message}`);
            }
        }
        console.log('\n✅ Firebase Firestore nettoyé avec succès!');
    }
    catch (error) {
        console.error('❌ Erreur lors du nettoyage Firebase:', error.message);
        // Ne pas faire échouer le script si Firebase n'est pas configuré
        if (error.message.includes('FIREBASE') || error.message.includes('firebase')) {
            console.log('   ℹ️  Firebase n\'est peut-être pas configuré, ce qui est normal si vous n\'utilisez pas Firebase');
        }
    }
}
cleanupFirebase()
    .then(() => {
    console.log('\n✅ Nettoyage terminé');
    process.exit(0);
})
    .catch((error) => {
    console.error('❌ Erreur:', error);
    process.exit(1);
});
//# sourceMappingURL=cleanup-firebase.js.map