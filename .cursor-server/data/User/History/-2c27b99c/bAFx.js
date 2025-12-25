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
} from "../../lib/cloudSync";

// Type local pour éviter les problèmes d'import (JSDoc pour TypeScript)
/**
 * @typedef {'NOT_AUTHENTICATED' | 'FIREBASE_DISABLED' | 'FIRESTORE_RULES' | 'NETWORK_ERROR' | 'UNKNOWN'} CloudSyncReason
 */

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
 * @param {any} error - Erreur Firestore
 * @returns {'FIRESTORE_RULES'|'NOT_AUTHENTICATED'|'NETWORK_ERROR'|'UNKNOWN'} Raison normalisée
 */
function getFirestoreErrorReason(error) {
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

/**
 * Sauvegarde les programmes dans Firebase Firestore
 * 
 * IMPORTANT : Cette fonction ne doit être appelée qu'APRÈS succès de l'API backend (PostgreSQL).
 * Utilisez syncToFirebaseBestEffort() pour une synchronisation non bloquante.
 * 
 * @param {Array} programs - Tableau de programmes à sauvegarder
 * @returns {Object} { success: boolean, reason?: CloudSyncReason, count?: number }
 */
export async function saveProgramsToCloud(programs = []) {
  try {
    // 1. Vérifier la configuration Firebase
    if (!isConfigValid()) {
      const status = getFirebaseStatus();
      console.warn(`[Firebase] ⚠️ DISABLED - Statut: ${status}`);
      updateCloudSyncState("disabled", "FIREBASE_DISABLED");
      return {
        success: false,
        reason: "FIREBASE_DISABLED",
      };
    }

    // 2. Vérifier que l'utilisateur est authentifié
    const { auth, db } = ensureApp();
    const currentUser = auth.currentUser;

    if (!currentUser) {
      console.warn("[Firebase] ⚠️ Utilisateur non authentifié");
      updateCloudSyncState("unauthenticated", "NOT_AUTHENTICATED");
      return {
        success: false,
        reason: "NOT_AUTHENTICATED",
      };
    }

    // 3. Vérifier que le tableau n'est pas vide (optionnel mais recommandé)
    if (!Array.isArray(programs)) {
      console.warn("[Firebase] ⚠️ Tableau de programmes invalide");
      return {
        success: false,
        reason: "UNKNOWN",
      };
    }

    console.log(
      `[Firebase] 💾 Sauvegarde de ${programs.length} programme(s) dans Firestore...`
    );

    const batch = writeBatch(db);
    const colRef = collection(db, "programs");

    // 4. Préparer les programmes à sauvegarder
    const incomingIds = new Set();
    for (const program of programs) {
      const id = program.id || crypto.randomUUID();
      incomingIds.add(id);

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

    // 5. Supprimer les programmes qui ne sont plus dans la liste
    const snapshot = await getDocs(colRef);
    for (const docSnap of snapshot.docs) {
      if (!incomingIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
      }
    }

    // 6. Commiter le batch
    await batch.commit();

    console.log(
      `[Firebase] ✅ ${programs.length} programme(s) sauvegardé(s) avec succès`
    );
    updateCloudSyncState("enabled");
    return {
      success: true,
      count: programs.length,
    };
  } catch (error) {
    const reason = error.code ? getFirestoreErrorReason(error) : "UNKNOWN";
    console.error("[Firebase] ❌ Erreur sauvegarde:", error);
    console.error("   Code:", error.code);
    console.error("   Message:", error.message);

    updateCloudSyncState("error", reason, error.message);
    return {
      success: false,
      reason,
    };
  }
}

/**
 * Écoute les changements en temps réel de la grille dans Firestore
 * 
 * @param {Function} callback - Fonction appelée à chaque changement
 * @returns {Function} Fonction de désabonnement
 */
export function onGlobalGrilleChange(callback) {
  if (!isConfigValid()) {
    updateCloudSyncState("disabled", "FIREBASE_DISABLED");
    return () => {};
  }

  try {
    const { auth, db } = ensureApp();

    // Vérifier l'authentification
    if (!auth.currentUser) {
      updateCloudSyncState("unauthenticated", "NOT_AUTHENTICATED");
      return () => {};
    }

    // Créer la requête avec protection contre les champs manquants
    const colRef = collection(db, "programs");
    
    // Utiliser une requête simple sans orderBy pour éviter les erreurs
    // si le champ 'start' n'existe pas sur certains documents
    // Firestore nécessite un index pour orderBy, donc on évite pour plus de robustesse
    let q = colRef;
    let useOrderBy = false;
    
    // Tenter d'utiliser orderBy si possible (mais ne pas échouer si impossible)
    try {
      q = query(colRef, orderBy("start", "asc"));
      useOrderBy = true;
    } catch (error) {
      // Si orderBy échoue (index manquant, champ absent, etc.), utiliser une requête simple
      console.warn("[Firebase] ⚠️ orderBy non disponible, utilisation d'une requête simple:", error.message);
      q = colRef;
      useOrderBy = false;
    }

    // Créer le listener avec gestion d'erreur complète
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        try {
          // Protection contre les snapshots invalides
          if (!snapshot || !snapshot.docs) {
            console.warn("[Firebase] ⚠️ Snapshot invalide, ignoré");
            return;
          }

          // Mapper les documents avec protection contre les données invalides
          const data = snapshot.docs
            .map((docSnap) => {
              try {
                const docData = docSnap.data();
                return {
                  id: docSnap.id || crypto.randomUUID(),
                  ...docData,
                };
              } catch (error) {
                console.warn(`[Firebase] ⚠️ Erreur mapping document ${docSnap.id}:`, error);
                return null;
              }
            })
            .filter((item) => item !== null); // Filtrer les documents invalides

          // Trier manuellement si orderBy n'a pas été utilisé
          if (!useOrderBy) {
            data.sort((a, b) => {
              try {
                const startA = a?.start || "";
                const startB = b?.start || "";
                return startA.localeCompare(startB);
              } catch (error) {
                // Si le tri échoue, garder l'ordre original
                console.warn("[Firebase] ⚠️ Erreur lors du tri:", error);
                return 0;
              }
            });
          }

          // Mettre à jour l'état et appeler le callback
          updateCloudSyncState("enabled");
          
          // Protection contre les callbacks qui échouent
          try {
            callback(data);
          } catch (callbackError) {
            console.error("[Firebase] ❌ Erreur dans le callback utilisateur:", callbackError);
            // Ne pas mettre à jour l'état en erreur si c'est le callback qui échoue
          }
        } catch (error) {
          console.error("[Firebase] ❌ Erreur dans callback onSnapshot:", error);
          updateCloudSyncState("error", "UNKNOWN", error.message);
        }
      },
      (error) => {
        // Gestion d'erreur explicite pour onSnapshot
        const reason = getFirestoreErrorReason(error);
        console.error("[Firebase] ❌ Erreur onSnapshot:", error);
        console.error("   Code:", error.code);
        console.error("   Message:", error.message);
        updateCloudSyncState("error", reason, error.message);
        
        // Ne pas appeler le callback en cas d'erreur pour éviter de casser l'UI
      }
    );

    return unsubscribe;
  } catch (error) {
    console.error("[Firebase] ❌ Erreur création onSnapshot:", error);
    updateCloudSyncState("error", "UNKNOWN", error.message);
    return () => {};
  }
}

export async function onAuthChange(handler) {
  if (!isConfigValid()) {
    handler(null);
    updateCloudSyncState("disabled", "FIREBASE_DISABLED");
    return () => {};
  }

  try {
    const { auth } = ensureApp();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        updateCloudSyncState("enabled");
      } else {
        updateCloudSyncState("unauthenticated", "NOT_AUTHENTICATED");
      }
      handler(user);
    });

    return unsubscribe;
  } catch (error) {
    console.error("[Firebase] ❌ Erreur onAuthChange:", error);
    updateCloudSyncState("error", "UNKNOWN", error.message);
    handler(null);
    return () => {};
  }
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
