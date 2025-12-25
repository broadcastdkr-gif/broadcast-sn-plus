/**
 * Hook React pour accéder à l'état de synchronisation Firebase
 */

import { useEffect, useState } from 'react'
import {
  getCloudSyncState,
  subscribeToCloudSyncState,
  CloudSyncState,
} from '../lib/cloudSync'

/**
 * Hook pour obtenir l'état de synchronisation Firebase
 * @returns État de synchronisation et fonction de rafraîchissement
 */
export function useCloudSync(): CloudSyncState & { refresh: () => void } {
  const [state, setState] = useState<CloudSyncState>(getCloudSyncState())

  useEffect(() => {
    // S'abonner aux changements d'état
    const unsubscribe = subscribeToCloudSyncState((newState) => {
      setState(newState)
    })

    // Nettoyer l'abonnement au démontage
    return unsubscribe
  }, [])

  return {
    ...state,
    refresh: () => {
      setState(getCloudSyncState())
    },
  }
}

