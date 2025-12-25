/**
 * Firebase Legacy API - Production Ready
 * 
 * Cette version améliore la robustesse et la gestion d'erreur
 * tout en conservant la compatibilité avec le code existant.
 */

import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  writeBatch,
  doc,
  serverTimestamp,
  onSnapshot,
  query,
  orderBy,
  where,
  limit,
  FirestoreError,
} from "firebase/firestore";
import {
  getFirebaseInstances,
  isFirebaseEnabled as checkFirebaseEnabled,
  getFirebaseStatus,
} from "../../lib/firebase";
import {
  updateCloudSyncState,
  CloudSyncReason,
} from "../../lib/cloudSync";

// Variables d'environnement
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

let appInstance = null;
let authInstance = null;
let dbInstance = null;
let analyticsInstance = null;

/**
 * Vérifie que la configuration Firebase est valide
 */
function isConfigValid() {
  return (
    Boolean(firebaseConfig.apiKey && firebaseConfig.projectId) &&
    checkFirebaseEnabled()
  );
}

/**
 * Convertit une erreur Firestore en raison normalisée
 */
function getFirestoreErrorReason(error: FirestoreError): CloudSyncReason {
  if (error.code === "permission-denied") {
    return "FIRESTORE_RULES";
  }
  if (error.code === "unauthenticated") {
    return "NOT_AUTHENTICATED";
  }
  if (error.code === "unavailable" || error.code === "deadline-exceeded") {
    return "NETWORK_ERROR";
  }
  return "UNKNOWN";
}

/**
 * Obtient ou initialise l'application Firebase
 */
function ensureApp() {
  if (!isConfigValid()) {
    throw new Error("Firebase non configuré");
  }

  // Utiliser le nouveau système d'initialisation si disponible
  try {
    const instances = getFirebaseInstances();
    return {
      auth: instances.auth,
      db: instances.db,
      analytics: instances.analytics,
    };
  } catch (error) {
    // Fallback vers l'ancien système si le nouveau n'est pas disponible
    if (!appInstance) {
      appInstance = initializeApp(firebaseConfig);
      authInstance = getAuth(appInstance);
      dbInstance = getFirestore(appInstance);

      if (typeof window !== "undefined") {
        isSupported()
          .then((supported) => {
            if (supported && !analyticsInstance) {
              try {
                analyticsInstance = getAnalytics(appInstance);
                console.log("[Firebase] Analytics initialisé");
              } catch (error) {
                console.warn("[Firebase] Erreur initialisation Analytics:", error);
              }
            }
          })
          .catch(() => {
            // Analytics non supporté
          });
      }
    }
    return {
      auth: authInstance,
      db: dbInstance,
      analytics: analyticsInstance,
    };
  }
}

export function isFirebaseEnabled() {
  return isConfigValid();
}

export async function loginUser(email, password) {
  if (!isConfigValid()) {
    updateCloudSyncState("disabled", "FIREBASE_DISABLED");
    return;
  }

  try {
    const { auth } = ensureApp();
    await signInWithEmailAndPassword(auth, email, password);
    updateCloudSyncState("enabled");
  } catch (error) {
    console.error("[Firebase] Erreur login:", error);
    updateCloudSyncState("error", "UNKNOWN", error.message);
    throw error;
  }
}

export async function loginWithGoogle() {
  if (!isConfigValid()) {
    updateCloudSyncState("disabled", "FIREBASE_DISABLED");
    throw new Error("Firebase non configuré");
  }

  try {
    const { auth } = ensureApp();
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const idToken = await result.user.getIdToken();

    updateCloudSyncState("enabled");
    return {
      user: result.user,
      idToken: idToken,
    };
  } catch (error) {
    console.error("[Firebase] Erreur login Google:", error);
    updateCloudSyncState("error", "UNKNOWN", error.message);
    throw error;
  }
}

export async function logoutUser() {
  if (!isConfigValid()) {
    return;
  }

  try {
    const { auth } = ensureApp();
    await signOut(auth);
    updateCloudSyncState("unauthenticated", "NOT_AUTHENTICATED");
  } catch (error) {
    console.error("[Firebase] Erreur logout:", error);
    updateCloudSyncState("error", "UNKNOWN", error.message);
  }
}

export async function loadProgramsFromCloud() {
  try {
    if (!isConfigValid()) {
      updateCloudSyncState("disabled", "FIREBASE_DISABLED");
      return [];
    }

    const { auth, db } = ensureApp();
    const currentUser = auth.currentUser;

    if (!currentUser) {
      updateCloudSyncState("unauthenticated", "NOT_AUTHENTICATED");
      return [];
    }

    console.log("[Firebase] 📥 Chargement des programmes depuis Firestore...");
    const snap = await getDocs(collection(db, "programs"));
    const programs = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    console.log(`[Firebase] ✅ ${programs.length} programme(s) chargé(s)`);
    updateCloudSyncState("enabled");
    return programs;
  } catch (error) {
    const reason = error.code ? getFirestoreErrorReason(error) : "UNKNOWN";
    console.error("[Firebase] ❌ Erreur chargement:", error);
    console.error("   Code:", error.code);
    console.error("   Message:", error.message);
    updateCloudSyncState("error", reason, error.message);
    return [];
  }
}

// Fonction pour nettoyer un objet en supprimant les valeurs undefined
function cleanObjectForFirebase(obj) {
  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    // Ignorer les valeurs undefined (Firebase ne les accepte pas)
    if (value !== undefined) {
      // Si c'est un objet, le nettoyer récursivement
      if (value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        const cleanedValue = cleanObjectForFirebase(value);
        // Ne garder que si l'objet nettoyé n'est pas vide
        if (Object.keys(cleanedValue).length > 0) {
          cleaned[key] = cleanedValue;
        }
      } else {
        cleaned[key] = value;
      }
    }
  }
  return cleaned;
}

export async function saveProgramsToCloud(programs = []) {
  try {
    // Vérifier la configuration Firebase
    if (!isConfigValid()) {
      console.warn('⚠️ Firebase non configuré - sauvegarde ignorée');
      return { success: false, error: 'Firebase non configuré' };
    }

    // Vérifier que l'utilisateur est authentifié
    const { auth, db } = ensureApp();
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      console.warn('⚠️ Utilisateur non authentifié - sauvegarde Firebase ignorée');
      return { success: false, error: 'Utilisateur non authentifié' };
    }

    console.log(`💾 Sauvegarde de ${programs.length} programme(s) dans Firebase...`);
    
    const batch = writeBatch(db);
    const colRef = collection(db, "programs");

    const incomingIds = new Set();
    for (const program of programs) {
      const id = program.id || crypto.randomUUID();
      incomingIds.add(id);
      
      // Nettoyer l'objet programme pour supprimer les valeurs undefined
      const cleanedProgram = cleanObjectForFirebase(program);
      
      batch.set(
        doc(db, "programs", id),
        {
          ...cleanedProgram,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    // Supprimer les programmes qui ne sont plus dans la liste
    const snapshot = await getDocs(colRef);
    for (const docSnap of snapshot.docs) {
      if (!incomingIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
      }
    }

    await batch.commit();
    console.log(`✅ ${programs.length} programme(s) sauvegardé(s) dans Firebase avec succès`);
    return { success: true, count: programs.length };
    
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde Firebase:', error);
    console.error('   Code:', error.code);
    console.error('   Message:', error.message);
    
    // Retourner l'erreur pour que l'appelant puisse la gérer
    return { 
      success: false, 
      error: error.message || 'Erreur inconnue',
      code: error.code 
    };
  }
}

export function onGlobalGrilleChange(callback) {
  if (!isConfigValid()) return () => {};
  const { db } = ensureApp();
  const q = query(collection(db, "programs"), orderBy("start", "asc"));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
    callback(data);
  });
}

export async function onAuthChange(handler) {
  if (!isConfigValid()) {
    handler(null);
    return () => {};
  }
  const { auth } = ensureApp();
  return onAuthStateChanged(auth, handler);
}

export async function getRecentAnalytics(uid, count = 50) {
  if (!isConfigValid()) return [];
  const { db } = ensureApp();
  const baseQuery = query(
    collection(db, "analytics"),
    where("uid", "==", uid),
    orderBy("createdAt", "desc"),
    limit(count)
  );
  const snap = await getDocs(baseQuery);
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}
