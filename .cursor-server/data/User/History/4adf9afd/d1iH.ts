/**
 * Firebase Sync Helper - Production Grade
 * 
 * Fonctions helper pour synchroniser Firebase de manière non bloquante
 * APRÈS que les opérations PostgreSQL aient réussi.
 * 
 * RÈGLE IMPORTANTE : Firebase ne doit être appelé qu'après succès de l'API backend.
 */

import { saveProgramsToCloud } from '../legacy/lib/firebase'
import type { CloudSyncReason } from './cloudSync'

/**
 * Type de retour normalisé pour toutes les opérations Firebase
 */
export type CloudSyncResult = {
  success: boolean
  reason?: CloudSyncReason
  count?: number
  message?: string
}

/**
 * Synchronise les programmes vers Firebase de manière non bloquante (best effort)
 * 
 * Cette fonction :
 * - Ne bloque jamais l'application
 * - Ne lance jamais d'exception
 * - Log les erreurs de manière explicite
 * - Retourne toujours un résultat normalisé
 * 
 * @param programs - Tableau de programmes à synchroniser
 * @returns Résultat de la synchronisation (toujours retourné, jamais d'exception)
 */
export async function syncToFirebaseBestEffort(
  programs: any[]
): Promise<CloudSyncResult> {
  try {
    // Vérifier que le tableau est valide
    if (!Array.isArray(programs)) {
      console.warn('[Firebase] ⚠️ Tableau invalide pour synchronisation Firebase')
      return {
        success: false,
        reason: 'UNKNOWN',
        message: 'Tableau de programmes invalide',
      }
    }

    // Appeler saveProgramsToCloud (déjà sécurisé)
    const result = await saveProgramsToCloud(programs)

    // Normaliser le résultat
    const normalized: CloudSyncResult = {
      success: result.success || false,
      reason: result.reason,
      count: result.count,
    }

    // Log selon le résultat (seulement pour les erreurs critiques)
    if (!normalized.success) {
      const reason = normalized.reason || 'UNKNOWN'
      
      // Ne pas logger les erreurs non critiques (Firebase désactivé, non authentifié)
      if (reason !== 'FIREBASE_DISABLED' && reason !== 'NOT_AUTHENTICATED') {
        console.warn(`[Firebase] ⚠️ Synchronisation échouée: ${reason}`)
      }
    }

    return normalized
  } catch (error) {
    // Protection ultime - ne jamais laisser une erreur casser l'application
    console.error('[Firebase] ❌ Erreur inattendue lors de la synchronisation:', error)
    return {
      success: false,
      reason: 'UNKNOWN',
      message: error instanceof Error ? error.message : 'Erreur inconnue',
    }
  }
}

/**
 * Synchronise un seul programme vers Firebase (best effort)
 * 
 * @param program - Programme à synchroniser
 * @returns Résultat de la synchronisation
 */
export async function syncProgramToFirebaseBestEffort(
  program: any
): Promise<CloudSyncResult> {
  return syncToFirebaseBestEffort([program])
}

