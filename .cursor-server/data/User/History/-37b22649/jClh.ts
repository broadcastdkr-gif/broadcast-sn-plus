/**
 * Service d'alertes - Point d'entrée principal
 * Gère l'initialisation et la planification des alertes
 */

import cron from 'node-cron'
import { loadAlertConfig } from './config.js'
import {
  checkPreparationAlerts,
  checkOnAirAlerts,
  checkAnomalyAlerts,
  scheduleDailyMorning,
  scheduleDailyEvening,
  scheduleEndOfService,
} from './scheduler.js'
import { alertLogger } from './logger.js'

const config = loadAlertConfig()

// ID de la grille officielle (à récupérer depuis la config ou la DB)
function getOfficialGridId(): string | null {
  return process.env.OFFICIAL_GRID_ID || null
}

/**
 * Initialise le système d'alertes
 * Configure les tâches cron pour les alertes automatiques
 */
export function initAlertSystem(): void {
  const gridId = getOfficialGridId()
  
  if (!gridId) {
    console.warn('⚠️ OFFICIAL_GRID_ID non configuré - alertes automatiques désactivées')
    return
  }

  alertLogger.info('Initialisation du système d\'alertes broadcast')

  // Vérifier la configuration
  if (!config.telegram.enabled && !config.email.enabled) {
    alertLogger.warn('Aucun canal d\'alerte activé (Telegram et Email désactivés)')
    return
  }

  // Programme journalier matin (04:30 par défaut)
  const [morningHour, morningMin] = config.schedules.dailyMorning.split(':').map(Number)
  cron.schedule(`${morningMin} ${morningHour} * * *`, () => {
    alertLogger.info('Envoi programme matin déclenché')
    scheduleDailyMorning(gridId).catch((error) => {
      alertLogger.error('Erreur programme matin', { gridId }, error)
    })
  })
  alertLogger.info(`Programme matin planifié`, { time: config.schedules.dailyMorning })

  // Programme journalier soir (13:30 par défaut)
  const [eveningHour, eveningMin] = config.schedules.dailyEvening.split(':').map(Number)
  cron.schedule(`${eveningMin} ${eveningHour} * * *`, () => {
    alertLogger.info('Envoi programme soir déclenché')
    scheduleDailyEvening(gridId).catch((error) => {
      alertLogger.error('Erreur programme soir', { gridId }, error)
    })
  })
  alertLogger.info(`Programme soir planifié`, { time: config.schedules.dailyEvening })

  // Vérification des alertes toutes les minutes
  cron.schedule('* * * * *', () => {
    checkPreparationAlerts(gridId).catch((error) => {
      alertLogger.error('Erreur vérification préparation', { gridId }, error)
    })
    checkOnAirAlerts(gridId).catch((error) => {
      alertLogger.error('Erreur vérification ON AIR', { gridId }, error)
    })
    checkAnomalyAlerts(gridId).catch((error) => {
      alertLogger.error('Erreur vérification anomalies', { gridId }, error)
    })
  })
  alertLogger.info('Vérifications automatiques activées', { interval: 'toutes les minutes' })

  // Fin de service (23:59)
  cron.schedule('59 23 * * *', () => {
    alertLogger.info('Envoi rapport fin de service déclenché')
    scheduleEndOfService(gridId).catch((error) => {
      alertLogger.error('Erreur rapport fin de service', { gridId }, error)
    })
  })
  alertLogger.info('Rapport fin de service planifié', { time: '23:59' })

  alertLogger.info('Système d\'alertes initialisé avec succès')
}

