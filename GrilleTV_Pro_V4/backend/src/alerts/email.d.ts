/**
 * Service d'envoi d'alertes via Email
 * Utilise nodemailer pour l'envoi
 */
import type { DailyScheduleBlock, PreparationAlert, OnAirAlert, AnomalyAlert, EndOfServiceReport } from './types.js';
/**
 * Envoie un email via nodemailer
 */
declare function sendEmail(subject: string, htmlBody: string, textBody: string): Promise<boolean>;
/**
 * Template Email HTML - Programme journalier
 */
declare function formatDailyScheduleEmail(block: DailyScheduleBlock, date: Date): {
    subject: string;
    html: string;
    text: string;
};
/**
 * Template Email HTML - Alerte de préparation
 */
declare function formatPreparationAlertEmail(alert: PreparationAlert): {
    subject: string;
    html: string;
    text: string;
};
/**
 * Template Email HTML - Alerte ON AIR
 */
declare function formatOnAirAlertEmail(alert: OnAirAlert): {
    subject: string;
    html: string;
    text: string;
};
/**
 * Template Email HTML - Alerte d'anomalie
 */
declare function formatAnomalyAlertEmail(alert: AnomalyAlert): {
    subject: string;
    html: string;
    text: string;
};
/**
 * Template Email HTML - Fin de service
 */
declare function formatEndOfServiceReportEmail(report: EndOfServiceReport): {
    subject: string;
    html: string;
    text: string;
};
export { sendEmail, formatDailyScheduleEmail, formatPreparationAlertEmail, formatOnAirAlertEmail, formatAnomalyAlertEmail, formatEndOfServiceReportEmail, };
//# sourceMappingURL=email.d.ts.map