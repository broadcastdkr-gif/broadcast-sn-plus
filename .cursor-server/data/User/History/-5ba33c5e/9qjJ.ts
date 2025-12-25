/**
 * @deprecated Ce fichier est legacy et sera supprimé.
 * Utilisez `lib/firebase.ts` et `legacy/lib/firebase.js` à la place.
 * 
 * Ce fichier est conservé temporairement pour la compatibilité avec `provider.ts`.
 * Migration prévue vers le nouveau système centralisé.
 */

import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'
import { getFirestore, collection, getDocs, addDoc, setDoc, doc, deleteDoc } from 'firebase/firestore'

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

let app: any = null
let db: any = null
let analytics: any = null

/**
 * @deprecated Utilisez `isFirebaseEnabled()` de `lib/firebase.ts` à la place
 */
export function firebaseEnabled(){ 
  console.warn('[Firebase] firebaseEnabled() est deprecated, utilisez isFirebaseEnabled() de lib/firebase.ts')
  return !!cfg.apiKey && !!cfg.projectId 
}

export function fb(){ 
  if(!app){ 
    app = initializeApp(cfg)
    db = getFirestore(app)
    
    // Initialiser Analytics si disponible
    if (typeof window !== 'undefined') {
      isSupported().then((supported) => {
        if (supported && !analytics) {
          try {
            analytics = getAnalytics(app)
            console.log('✅ Firebase Analytics initialisé')
          } catch (error) {
            console.warn('⚠️ Erreur initialisation Analytics:', error)
          }
        }
      }).catch(() => {
        // Analytics non supporté
      })
    }
  }
  return db 
}

// Fonction pour nettoyer un objet en supprimant les valeurs undefined (Firebase ne les accepte pas)
function cleanObjectForFirebase(obj: any): any {
  if (obj === null || obj === undefined) return null
  if (Array.isArray(obj)) {
    return obj.map(item => cleanObjectForFirebase(item))
  }
  if (typeof obj === 'object' && !(obj instanceof Date)) {
    const cleaned: any = {}
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = cleanObjectForFirebase(value)
      }
    }
    return cleaned
  }
  return obj
}

export async function fbList(col: 'programs'|'categories'){
  const snap = await getDocs(collection(fb(), col))
  return snap.docs.map(d=> ({ id: d.id, ...d.data() } as any))
}
export async function fbAdd(col: 'programs'|'categories', data:any){
  const cleanedData = cleanObjectForFirebase(data)
  const ref = await addDoc(collection(fb(), col), cleanedData)
  return { id: ref.id, ...cleanedData }
}
export async function fbSet(col: 'programs'|'categories', id:string, data:any){
  const cleanedData = cleanObjectForFirebase(data)
  await setDoc(doc(fb(), col, id), cleanedData, { merge: true })
  return { id, ...cleanedData }
}
export async function fbDelete(col: 'programs'|'categories', id:string){
  await deleteDoc(doc(fb(), col, id))
  return { ok: true }
}
