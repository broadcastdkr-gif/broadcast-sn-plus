/**
 * Cloud Sync State Management
 * 
 * Gère l'état de synchronisation Firebase de manière centralisée
 * et expose des fonctions pour mettre à jour cet état.
 */

export type CloudSyncStatus = 
  | 'enabled'      // Firebase configuré et utilisateur authentifié
  | 'disabled'     // Firebase non configuré
  | 'unauthenticated' // Firebase configuré mais utilisateur non connecté
  | 'error'        // Erreur lors de la synchronisation

export type CloudSyncReason = 
  | 'NOT_AUTHENTICATED'
  | 'FIREBASE_DISABLED'
  | 'FIRESTORE_RULES'
  | 'NETWORK_ERROR'
  | 'UNKNOWN'

export interface CloudSyncState {
  status: CloudSyncStatus
  reason?: CloudSyncReason
  lastSync?: Date
  error?: string
}

// État global de synchronisation
let syncState: CloudSyncState = {
  status: 'disabled',
}

// Listeners pour les changements d'état
type SyncStateListener = (state: CloudSyncState) => void
const listeners: Set<SyncStateListener> = new Set()

/**
 * Met à jour l'état de synchronisation et notifie les listeners
 */
export function updateCloudSyncState(
  status: CloudSyncStatus,
  reason?: CloudSyncReason,
  error?: string
): void {
  syncState = {
    status,
    reason,
    error,
    lastSync: status === 'enabled' ? new Date() : syncState.lastSync,
  }

  // Notifier tous les listeners
  listeners.forEach((listener) => {
    try {
      listener(syncState)
    } catch (error) {
      console.error('[CloudSync] Erreur dans listener:', error)
    }
  })
}

/**
 * Obtient l'état actuel de synchronisation
 */
export function getCloudSyncState(): CloudSyncState {
  return { ...syncState }
}

/**
 * S'abonne aux changements d'état de synchronisation
 * @returns Fonction de désabonnement
 */
export function subscribeToCloudSyncState(
  listener: SyncStateListener
): () => void {
  listeners.add(listener)
  
  // Appeler immédiatement avec l'état actuel
  try {
    listener(syncState)
  } catch (error) {
    console.error('[CloudSync] Erreur lors de l\'appel initial du listener:', error)
  }

  // Retourner la fonction de désabonnement
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Réinitialise l'état de synchronisation
 */
export function resetCloudSyncState(): void {
  updateCloudSyncState('disabled')
}

