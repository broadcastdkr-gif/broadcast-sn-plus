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
} from "firebase/firestore";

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

function isConfigValid() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

function ensureApp() {
  if (!isConfigValid()) {
    throw new Error("Firebase non configuré");
  }
  if (!appInstance) {
    appInstance = initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    dbInstance = getFirestore(appInstance);
    
    // Initialiser Analytics si disponible (uniquement dans le navigateur)
    if (typeof window !== 'undefined') {
      isSupported().then((supported) => {
        if (supported && !analyticsInstance) {
          try {
            analyticsInstance = getAnalytics(appInstance);
            console.log('✅ Firebase Analytics initialisé');
          } catch (error) {
            console.warn('⚠️ Erreur initialisation Analytics:', error);
          }
        }
      }).catch(() => {
        // Analytics non supporté ou erreur
      });
    }
  }
  return { auth: authInstance, db: dbInstance, analytics: analyticsInstance };
}

export function isFirebaseEnabled() {
  return isConfigValid();
}

export async function loginUser(email, password) {
  if (!isConfigValid()) return;
  const { auth } = ensureApp();
  await signInWithEmailAndPassword(auth, email, password);
}

export async function loginWithGoogle() {
  if (!isConfigValid()) {
    throw new Error("Firebase non configuré");
  }
  const { auth } = ensureApp();
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  
  // Obtenir le token ID de Firebase
  const idToken = await result.user.getIdToken();
  
  return {
    user: result.user,
    idToken: idToken,
  };
}

export async function logoutUser() {
  if (!isConfigValid()) return;
  const { auth } = ensureApp();
  await signOut(auth);
}

export async function loadProgramsFromCloud() {
  if (!isConfigValid()) return [];
  const { db } = ensureApp();
  const snap = await getDocs(collection(db, "programs"));
  return snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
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
  if (!isConfigValid()) return;
  const { db } = ensureApp();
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

  const snapshot = await getDocs(colRef);
  for (const docSnap of snapshot.docs) {
    if (!incomingIds.has(docSnap.id)) {
      batch.delete(docSnap.ref);
    }
  }

  await batch.commit();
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
