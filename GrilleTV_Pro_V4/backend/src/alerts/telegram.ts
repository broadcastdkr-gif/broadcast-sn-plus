/**
 * Service d'envoi d'alertes via Telegram
 */

import axios from 'axios'
import { loadAlertConfig } from './config.js'
import type { Program, DailyScheduleBlock, PreparationAlert, OnAirAlert, AnomalyAlert, EndOfServiceReport } from './types.js'

const config = loadAlertConfig()

/**
 * Envoie un message Telegram
 */
async function sendTelegramMessage(message: string): Promise<boolean> {
  if (!config.telegram.enabled || !config.telegram.botToken || !config.telegram.chatId) {
    console.log('⚠️ Telegram désactivé ou non configuré')
    return false
  }

  try {
    const url = `https://api.telegram.org/bot${config.telegram.botToken}/sendMessage`
    await axios.post(url, {
      chat_id: config.telegram.chatId,
      text: message,
      parse_mode: 'HTML',
    })
    return true
  } catch (error: any) {
    console.error('❌ Erreur envoi Telegram:', error.message)
    return false
  }
}

/**
 * Template Telegram - Programme journalier
 */
function formatDailyScheduleTelegram(block: DailyScheduleBlock, date: Date): string {
  const periodLabel = block.period === 'MORNING' ? '🌅 MATIN' : '🌆 SOIR'
  const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const gridNameLabel = block.gridName ? ` - ${block.gridName}` : ''
  
  let message = `<b>📺 PROGRAMME ${periodLabel}${gridNameLabel}</b>\n`
  message += `<b>${dateStr.toUpperCase()}</b>\n`
  message += `⏰ ${block.startTime} → ${block.endTime}\n\n`

  if (block.hasGap || block.programs.length === 0) {
    message += `📻 <i>Animation / Xassida / Playlist automatique</i>\n\n`
  }

  block.programs.forEach((program) => {
    const icon = getProgramIcon(program.type)
    const status = getStatusBadge(program.opStatus)
    message += `${icon} <b>${program.startTime}</b> - ${program.title}\n`
    message += `   ${status} | ${formatDuration(program.durationMin)}\n`
    if (program.description) {
      message += `   <i>${program.description}</i>\n`
    }
    message += `\n`
  })

  return message
}

/**
 * Template Telegram - Alerte de préparation
 */
function formatPreparationAlertTelegram(alert: PreparationAlert): string {
  const icon = getAlertIcon(alert.alertType)
  const typeLabel = getAlertTypeLabel(alert.alertType)
  
  let message = `${icon} <b>ALERTE PRÉPARATION ${typeLabel}</b>\n\n`
  message += `📺 <b>${alert.program.title}</b>\n`
  message += `⏰ Diffusion prévue : <b>${alert.program.startTime}</b>\n`
  message += `⏳ Dans <b>${alert.minutesBefore} minutes</b>\n`
  message += `📋 Type : ${getProgramTypeLabel(alert.program.type)}\n`
  message += `⏱️ Durée : ${formatDuration(alert.program.durationMin)}\n`
  
  if (alert.program.description) {
    message += `\n📝 ${alert.program.description}\n`
  }

  message += `\n✅ <i>Vérifiez la préparation technique</i>`

  return message
}

/**
 * Template Telegram - Alerte ON AIR
 */
function formatOnAirAlertTelegram(alert: OnAirAlert): string {
  const timeRemaining = formatDuration(alert.timeRemaining)
  
  let message = `🔴 <b>ON AIR</b>\n\n`
  message += `📺 <b>${alert.program.title}</b>\n`
  message += `⏰ ${alert.program.startTime} - ${alert.program.endTime}\n`
  message += `⏳ Temps restant : <b>${timeRemaining}</b>\n`
  message += `📋 ${getProgramTypeLabel(alert.program.type)}\n`
  message += `⏱️ Durée totale : ${formatDuration(alert.program.durationMin)}\n`

  return message
}

/**
 * Template Telegram - Alerte d'anomalie
 */
function formatAnomalyAlertTelegram(alert: AnomalyAlert): string {
  const icon = getAnomalyIcon(alert.type)
  const typeLabel = getAnomalyTypeLabel(alert.type)
  
  let message = `${icon} <b>⚠️ ALERTE ANOMALIE</b>\n\n`
  message += `Type : <b>${typeLabel}</b>\n`
  message += `📺 Programme : <b>${alert.program.title}</b>\n`
  message += `⏰ Horaire prévu : ${alert.expectedTime || alert.program.startTime}\n`
  
  if (alert.actualTime) {
    message += `⏰ Horaire réel : ${alert.actualTime}\n`
  }
  
  message += `\n📋 ${alert.message}\n`
  message += `\n🔧 <i>Action requise</i>`

  return message
}

/**
 * Template Telegram - Fin de service
 */
function formatEndOfServiceReportTelegram(report: EndOfServiceReport): string {
  const dateStr = report.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const gridNameLabel = report.gridName ? ` - ${report.gridName}` : ''
  
  let message = `📊 <b>RÉSUMÉ FIN DE SERVICE${gridNameLabel}</b>\n\n`
  message += `📅 ${dateStr.toUpperCase()}\n\n`
  message += `📺 Programmes diffusés : <b>${report.totalPrograms}</b>\n`
  message += `🎙️ Directs : <b>${report.directCount}</b>\n`
  message += `💼 Plateaux commerciaux : <b>${report.commercialCount}</b>\n`
  message += `⭐ Événements spéciaux : <b>${report.specialCount}</b>\n`

  if (report.incidents.length > 0) {
    message += `\n⚠️ <b>Incidents : ${report.incidents.length}</b>\n`
    report.incidents.forEach((incident) => {
      message += `   • ${getAnomalyTypeLabel(incident.type)} : ${incident.program.title}\n`
    })
  } else {
    message += `\n✅ <i>Aucun incident</i>\n`
  }

  message += `\n${report.summary}`

  return message
}

// Fonctions utilitaires
function getProgramIcon(type: string): string {
  const icons: Record<string, string> = {
    LIVE: '🎙️',
    REPLAY: '📺',
    PAD: '📻',
    ADS: '💼',
    SPECIAL: '⭐',
    COMMERCIAL: '💼',
  }
  return icons[type] || '📺'
}

function getStatusBadge(status: string): string {
  const badges: Record<string, string> = {
    PLANNED: '📋',
    CONFIRMED: '✅',
    IN_PRODUCTION: '🎬',
    READY: '🟢',
    ON_AIR: '🔴',
    DONE: '✔️',
    DELAYED: '⏰',
    OVERRUN: '⏳',
    SKIPPED: '⏭️',
    MANUAL_OVERRIDE: '🔧',
  }
  return badges[status] || '📋'
}

function getAlertIcon(type: string): string {
  const icons: Record<string, string> = {
    DIRECT: '🎙️',
    COMMERCIAL: '💼',
    ADS: '💼',
    SPECIAL: '⭐',
  }
  return icons[type] || '📺'
}

function getAlertTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    DIRECT: 'DIRECT',
    COMMERCIAL: 'PLATEAU COMMERCIAL',
    ADS: 'PLATEAU COMMERCIAL',
    SPECIAL: 'ÉVÉNEMENT SPÉCIAL',
  }
  return labels[type] || type
}

function getProgramTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    LIVE: 'Direct',
    REPLAY: 'Rediffusion',
    PAD: 'PAD',
    ADS: 'Plateau commercial',
    SPECIAL: 'Événement spécial',
  }
  return labels[type] || type
}

function getAnomalyIcon(type: string): string {
  const icons: Record<string, string> = {
    NOT_STARTED: '⏰',
    DELAYED: '⏳',
    OVERRUN: '⏱️',
    SKIPPED: '⏭️',
    MANUAL_OVERRIDE: '🔧',
  }
  return icons[type] || '⚠️'
}

function getAnomalyTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    NOT_STARTED: 'Programme non démarré',
    DELAYED: 'Retard',
    OVERRUN: 'Dépassement',
    SKIPPED: 'Programme sauté',
    MANUAL_OVERRIDE: 'Override manuel',
  }
  return labels[type] || type
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0) {
    return `${hours}h${mins > 0 ? mins : ''}`
  }
  return `${mins}min`
}

export {
  sendTelegramMessage,
  formatDailyScheduleTelegram,
  formatPreparationAlertTelegram,
  formatOnAirAlertTelegram,
  formatAnomalyAlertTelegram,
  formatEndOfServiceReportTelegram,
}

