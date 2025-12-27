/**
 * Service d'envoi d'alertes via Email
 * Utilise nodemailer pour l'envoi
 */

import { loadAlertConfig } from './config.js'
import type { Program, DailyScheduleBlock, PreparationAlert, OnAirAlert, AnomalyAlert, EndOfServiceReport } from './types.js'
import * as nodemailer from 'nodemailer'

const config = loadAlertConfig()

// Transporter nodemailer (créé une seule fois)
let transporter: nodemailer.Transporter | null = null

/**
 * Initialise le transporter nodemailer
 */
function getTransporter(): nodemailer.Transporter | null {
  if (!config.email.enabled) {
    return null
  }

  if (!transporter && config.email.smtpHost && config.email.smtpUser && config.email.smtpPassword) {
    transporter = nodemailer.createTransport({
      host: config.email.smtpHost,
      port: config.email.smtpPort || 587,
      secure: config.email.smtpPort === 465,
      auth: {
        user: config.email.smtpUser,
        pass: config.email.smtpPassword,
      },
    })
  }

  return transporter
}

/**
 * Envoie un email via nodemailer
 */
async function sendEmail(subject: string, htmlBody: string, textBody: string): Promise<boolean> {
  if (!config.email.enabled) {
    console.log('⚠️ Email désactivé')
    return false
  }

  if (config.email.toEmails.length === 0) {
    console.log('⚠️ Aucun destinataire email configuré')
    return false
  }

  try {
    const mailTransporter = getTransporter()
    if (!mailTransporter) {
      console.error('❌ Transporter email non configuré')
      return false
    }

    await mailTransporter.sendMail({
      from: config.email.fromEmail || 'noreply@broadcastsnplus.com',
      to: config.email.toEmails.join(', '),
      subject,
      text: textBody,
      html: htmlBody,
    })

    console.log(`✅ Email envoyé: ${subject}`)
    return true
  } catch (error: any) {
    console.error('❌ Erreur envoi email:', error.message)
    return false
  }
}

/**
 * Template Email HTML - Programme journalier
 */
function formatDailyScheduleEmail(block: DailyScheduleBlock, date: Date): { subject: string; html: string; text: string } {
  const periodLabel = block.period === 'MORNING' ? 'MATIN' : 'SOIR'
  const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const gridNameLabel = block.gridName ? ` - ${block.gridName}` : ''
  
  const subject = `📺 Programme ${periodLabel}${gridNameLabel} - ${dateStr}`

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { background: #1e40af; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .program { border-left: 4px solid #3b82f6; padding: 10px; margin: 10px 0; background: #f3f4f6; }
        .time { font-weight: bold; color: #1e40af; }
        .gap { font-style: italic; color: #6b7280; padding: 20px; text-align: center; }
        .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📺 PROGRAMME ${periodLabel}${gridNameLabel}</h1>
        <p>${dateStr.toUpperCase()}</p>
        <p>⏰ ${block.startTime} → ${block.endTime}</p>
      </div>
      <div class="content">
  `

  if (block.hasGap || block.programs.length === 0) {
    html += `<div class="gap">📻 <i>Animation / Xassida / Playlist automatique</i></div>`
  }

  block.programs.forEach((program) => {
    const icon = getProgramIcon(program.type)
    html += `
      <div class="program">
        <div class="time">${icon} ${program.startTime} - ${program.endTime}</div>
        <h3>${program.title}</h3>
        <p><strong>Type:</strong> ${getProgramTypeLabel(program.type)} | <strong>Durée:</strong> ${formatDuration(program.durationMin)}</p>
        ${program.description ? `<p><em>${program.description}</em></p>` : ''}
      </div>
    `
  })

  html += `
      </div>
      <div class="footer">
        <p>GrilleTV Pro - Broadcast SN+</p>
        <p>Ce message est généré automatiquement</p>
      </div>
    </body>
    </html>
  `

  // Version texte
  let text = `PROGRAMME ${periodLabel}${gridNameLabel}\n${dateStr.toUpperCase()}\n${block.startTime} → ${block.endTime}\n\n`
  if (block.hasGap || block.programs.length === 0) {
    text += `Animation / Xassida / Playlist automatique\n\n`
  }
  block.programs.forEach((program) => {
    text += `${program.startTime} - ${program.endTime} | ${program.title}\n`
    text += `Type: ${getProgramTypeLabel(program.type)} | Durée: ${formatDuration(program.durationMin)}\n`
    if (program.description) {
      text += `${program.description}\n`
    }
    text += `\n`
  })

  return { subject, html, text }
}

/**
 * Template Email HTML - Alerte de préparation
 */
function formatPreparationAlertEmail(alert: PreparationAlert): { subject: string; html: string; text: string } {
  const typeLabel = getAlertTypeLabel(alert.alertType)
  const subject = `⚠️ Alerte Préparation ${typeLabel} - ${alert.program.title}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .alert { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px; }
        .program { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .time { font-size: 24px; font-weight: bold; color: #dc2626; }
      </style>
    </head>
    <body>
      <div class="alert">
        <h1>⚠️ ALERTE PRÉPARATION ${typeLabel}</h1>
        <div class="program">
          <h2>${alert.program.title}</h2>
          <p class="time">⏰ Diffusion prévue : ${alert.program.startTime}</p>
          <p><strong>⏳ Dans ${alert.minutesBefore} minutes</strong></p>
          <p><strong>Type:</strong> ${getProgramTypeLabel(alert.program.type)}</p>
          <p><strong>Durée:</strong> ${formatDuration(alert.program.durationMin)}</p>
          ${alert.program.description ? `<p><em>${alert.program.description}</em></p>` : ''}
        </div>
        <p><strong>✅ Vérifiez la préparation technique</strong></p>
      </div>
    </body>
    </html>
  `

  const text = `ALERTE PRÉPARATION ${typeLabel}\n\n${alert.program.title}\nDiffusion prévue: ${alert.program.startTime}\nDans ${alert.minutesBefore} minutes\n\nVérifiez la préparation technique`

  return { subject, html, text }
}

/**
 * Template Email HTML - Alerte ON AIR
 */
function formatOnAirAlertEmail(alert: OnAirAlert): { subject: string; html: string; text: string } {
  const subject = `🔴 ON AIR - ${alert.program.title}`
  const timeRemaining = formatDuration(alert.timeRemaining)

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .onair { background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px; }
        .program { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .time { font-size: 24px; font-weight: bold; color: #dc2626; }
      </style>
    </head>
    <body>
      <div class="onair">
        <h1>🔴 ON AIR</h1>
        <div class="program">
          <h2>${alert.program.title}</h2>
          <p class="time">⏰ ${alert.program.startTime} - ${alert.program.endTime}</p>
          <p><strong>⏳ Temps restant : ${timeRemaining}</strong></p>
          <p><strong>Type:</strong> ${getProgramTypeLabel(alert.program.type)}</p>
          <p><strong>Durée totale:</strong> ${formatDuration(alert.program.durationMin)}</p>
        </div>
      </div>
    </body>
    </html>
  `

  const text = `ON AIR\n\n${alert.program.title}\n${alert.program.startTime} - ${alert.program.endTime}\nTemps restant: ${timeRemaining}`

  return { subject, html, text }
}

/**
 * Template Email HTML - Alerte d'anomalie
 */
function formatAnomalyAlertEmail(alert: AnomalyAlert): { subject: string; html: string; text: string } {
  const typeLabel = getAnomalyTypeLabel(alert.type)
  const subject = `⚠️ Alerte Anomalie - ${typeLabel} - ${alert.program.title}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .alert { background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px; }
        .program { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="alert">
        <h1>⚠️ ALERTE ANOMALIE</h1>
        <p><strong>Type:</strong> ${typeLabel}</p>
        <div class="program">
          <h2>${alert.program.title}</h2>
          <p><strong>Horaire prévu:</strong> ${alert.expectedTime || alert.program.startTime}</p>
          ${alert.actualTime ? `<p><strong>Horaire réel:</strong> ${alert.actualTime}</p>` : ''}
          <p>${alert.message}</p>
        </div>
        <p><strong>🔧 Action requise</strong></p>
      </div>
    </body>
    </html>
  `

  const text = `ALERTE ANOMALIE\n\nType: ${typeLabel}\nProgramme: ${alert.program.title}\nHoraire prévu: ${alert.expectedTime || alert.program.startTime}\n\n${alert.message}\n\nAction requise`

  return { subject, html, text }
}

/**
 * Template Email HTML - Fin de service
 */
function formatEndOfServiceReportEmail(report: EndOfServiceReport): { subject: string; html: string; text: string } {
  const dateStr = report.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const gridNameLabel = report.gridName ? ` - ${report.gridName}` : ''
  const subject = `📊 Résumé Fin de Service${gridNameLabel} - ${dateStr}`

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { background: #1e40af; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .stats { display: flex; justify-content: space-around; margin: 20px 0; }
        .stat { text-align: center; padding: 15px; background: #f3f4f6; border-radius: 5px; }
        .stat-number { font-size: 32px; font-weight: bold; color: #1e40af; }
        .incidents { background: #fee2e2; padding: 15px; margin: 20px 0; border-radius: 5px; }
        .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📊 RÉSUMÉ FIN DE SERVICE${gridNameLabel}</h1>
        <p>${dateStr.toUpperCase()}</p>
      </div>
      <div class="content">
        <div class="stats">
          <div class="stat">
            <div class="stat-number">${report.totalPrograms}</div>
            <div>Programmes diffusés</div>
          </div>
          <div class="stat">
            <div class="stat-number">${report.directCount}</div>
            <div>Directs</div>
          </div>
          <div class="stat">
            <div class="stat-number">${report.commercialCount}</div>
            <div>Plateaux commerciaux</div>
          </div>
          <div class="stat">
            <div class="stat-number">${report.specialCount}</div>
            <div>Événements spéciaux</div>
          </div>
        </div>
  `

  if (report.incidents.length > 0) {
    html += `
      <div class="incidents">
        <h2>⚠️ Incidents (${report.incidents.length})</h2>
        <ul>
    `
    report.incidents.forEach((incident) => {
      html += `<li><strong>${getAnomalyTypeLabel(incident.type)}</strong> : ${incident.program.title}</li>`
    })
    html += `</ul></div>`
  } else {
    html += `<p style="text-align: center; color: green; font-size: 18px;">✅ Aucun incident</p>`
  }

  html += `
        <div style="margin-top: 20px; padding: 15px; background: #f3f4f6; border-radius: 5px;">
          <p>${report.summary}</p>
        </div>
      </div>
      <div class="footer">
        <p>GrilleTV Pro - Broadcast SN+</p>
        <p>Ce message est généré automatiquement</p>
      </div>
    </body>
    </html>
  `

  let text = `RÉSUMÉ FIN DE SERVICE${gridNameLabel}\n${dateStr.toUpperCase()}\n\n`
  text += `Programmes diffusés: ${report.totalPrograms}\n`
  text += `Directs: ${report.directCount}\n`
  text += `Plateaux commerciaux: ${report.commercialCount}\n`
  text += `Événements spéciaux: ${report.specialCount}\n\n`
  if (report.incidents.length > 0) {
    text += `Incidents: ${report.incidents.length}\n`
    report.incidents.forEach((incident) => {
      text += `- ${getAnomalyTypeLabel(incident.type)}: ${incident.program.title}\n`
    })
  } else {
    text += `Aucun incident\n`
  }
  text += `\n${report.summary}`

  return { subject, html, text }
}

// Fonctions utilitaires (réutilisées depuis telegram.ts)
function getProgramIcon(type: string): string {
  const icons: Record<string, string> = {
    LIVE: '🎙️',
    REPLAY: '📺',
    PAD: '📻',
    ADS: '💼',
    SPECIAL: '⭐',
  }
  return icons[type] || '📺'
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

function getAlertTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    DIRECT: 'DIRECT',
    COMMERCIAL: 'PLATEAU COMMERCIAL',
    ADS: 'PLATEAU COMMERCIAL',
    SPECIAL: 'ÉVÉNEMENT SPÉCIAL',
  }
  return labels[type] || type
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
  sendEmail,
  formatDailyScheduleEmail,
  formatPreparationAlertEmail,
  formatOnAirAlertEmail,
  formatAnomalyAlertEmail,
  formatEndOfServiceReportEmail,
}

