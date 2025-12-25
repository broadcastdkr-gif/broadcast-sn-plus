/**
 * Firebase Configuration & Initialization - Production Ready
 * 
 * Ce module gère l'initialisation robuste de Firebase avec vérification explicite
 * de toutes les variables d'environnement requises.
 * 
 * Rôle de Firebase dans GrilleTV Pro :
 * - Synchronisation temps réel entre utilisateurs
 * - Collaboration multi-utilisateurs
 * - PostgreSQL reste la source de vérité principale
 */

import { initializeApp, FirebaseApp, getApps } from 'firebase/app'
import { getAnalytics, isSupported, Analytics } from 'firebase/analytics'
import { getAuth, Auth } from 'firebase/auth'
import { getFirestore, Firestore } from 'firebase/firestore'

// Variables d'environnement requises pour Firebase
const REQUIRED_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const

const OPTIONAL_ENV_VARS = [
  'VITE_FIREBASE_MEASUREMENT_ID',
] as const

interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
  measurementId?: string
}

/**
 * Vérifie que TOUTES les variables d'environnement Firebase sont présentes
 * @returns {Object} { enabled: boolean, missing: string[], config: FirebaseConfig | null }
 */
export function checkFirebaseConfig(): {
  enabled: boolean
  missing: string[]
  config: FirebaseConfig | null
} {
  const missing: string[] = []
  const env = import.meta.env

  // Vérifier les variables requises
  for (const varName of REQUIRED_ENV_VARS) {
    const value = env[varName]
    if (!value || typeof value !== 'string' || value.trim() === '') {
      missing.push(varName)
    }
  }

  if (missing.length > 0) {
    return {
      enabled: false,
      missing,
      config: null,
    }
  }

  // Construire la configuration
  const config: FirebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY!,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: env.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: env.VITE_FIREBASE_APP_ID!,
  }

  // Ajouter measurementId si présent (optionnel)
  if (env.VITE_FIREBASE_MEASUREMENT_ID) {
    config.measurementId = env.VITE_FIREBASE_MEASUREMENT_ID
  }

  return {
    enabled: true,
    missing: [],
    config,
  }
}

// État global de l'instance Firebase
let appInstance: FirebaseApp | null = null
let authInstance: Auth | null = null
let dbInstance: Firestore | null = null
let analyticsInstance: Analytics | null = null
let initializationStatus: 'uninitialized' | 'enabled' | 'disabled' = 'uninitialized'

/**
 * Initialise Firebase de manière robuste avec vérification explicite
 * @returns {Object} { app, auth, db, analytics, status }
 */
export function initializeFirebase(): {
  app: FirebaseApp | null
  auth: Auth | null
  db: Firestore | null
  analytics: Analytics | null
  status: 'enabled' | 'disabled'
} {
  // Si déjà initialisé, retourner les instances
  if (appInstance && initializationStatus === 'enabled') {
    return {
      app: appInstance,
      auth: authInstance!,
      db: dbInstance!,
      analytics: analyticsInstance,
      status: 'enabled',
    }
  }

  // Vérifier la configuration
  const { enabled, missing, config } = checkFirebaseConfig()

  if (!enabled || !config) {
    const missingList = missing.join(', ')
    console.warn(
      `[Firebase] DISABLED - Variables manquantes: ${missingList}`
    )
    initializationStatus = 'disabled'
    return {
      app: null,
      auth: null,
      db: null,
      analytics: null,
      status: 'disabled',
    }
  }

  try {
    // Vérifier si une app existe déjà (éviter double initialisation)
    const existingApps = getApps()
    if (existingApps.length > 0) {
      appInstance = existingApps[0]
      console.log('[Firebase] ENABLED - Utilisation de l\'instance existante')
    } else {
      appInstance = initializeApp(config)
      console.log('[Firebase] ENABLED - Initialisation réussie')
    }

    authInstance = getAuth(appInstance)
    dbInstance = getFirestore(appInstance)

    // Initialiser Analytics de manière asynchrone (non bloquant)
    if (typeof window !== 'undefined') {
      isSupported()
        .then((supported) => {
          if (supported && !analyticsInstance) {
            try {
              analyticsInstance = getAnalytics(appInstance!)
              console.log('[Firebase] Analytics initialisé')
            } catch (error) {
              console.warn('[Firebase] Erreur initialisation Analytics:', error)
            }
          }
        })
        .catch(() => {
          // Analytics non supporté, ce n'est pas critique
        })
    }

    initializationStatus = 'enabled'
    return {
      app: appInstance,
      auth: authInstance,
      db: dbInstance,
      analytics: analyticsInstance,
      status: 'enabled',
    }
  } catch (error) {
    console.error('[Firebase] Erreur lors de l\'initialisation:', error)
    initializationStatus = 'disabled'
    return {
      app: null,
      auth: null,
      db: null,
      analytics: null,
      status: 'disabled',
    }
  }
}

/**
 * Obtient les instances Firebase (initialise si nécessaire)
 * @throws {Error} Si Firebase n'est pas configuré
 */
export function getFirebaseInstances(): {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  analytics: Analytics | null
} {
  const { app, auth, db, analytics, status } = initializeFirebase()

  if (status === 'disabled' || !app || !auth || !db) {
    throw new Error('Firebase n\'est pas configuré ou initialisé')
  }

  return {
    app,
    auth,
    db,
    analytics,
  }
}

/**
 * Vérifie si Firebase est activé et configuré
 */
export function isFirebaseEnabled(): boolean {
  const { enabled } = checkFirebaseConfig()
  return enabled
}

/**
 * Obtient le statut d'initialisation Firebase
 */
export function getFirebaseStatus(): 'enabled' | 'disabled' | 'uninitialized' {
  if (initializationStatus !== 'uninitialized') {
    return initializationStatus
  }
  const { enabled } = checkFirebaseConfig()
  return enabled ? 'enabled' : 'disabled'
}

// Initialiser au chargement du module
if (typeof window !== 'undefined') {
  initializeFirebase()
}

