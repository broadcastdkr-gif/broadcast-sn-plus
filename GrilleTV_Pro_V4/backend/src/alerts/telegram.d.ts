/**
 * Service d'envoi d'alertes via Telegram
 */
import type { DailyScheduleBlock, PreparationAlert, OnAirAlert, AnomalyAlert, EndOfServiceReport } from './types.js';
/**
 * Envoie un message Telegram
 */
declare function sendTelegramMessage(message: string): Promise<boolean>;
/**
 * Template Telegram - Programme journalier
 */
declare function formatDailyScheduleTelegram(block: DailyScheduleBlock, date: Date): string;
/**
 * Template Telegram - Alerte de préparation
 */
declare function formatPreparationAlertTelegram(alert: PreparationAlert): string;
/**
 * Template Telegram - Alerte ON AIR
 */
declare function formatOnAirAlertTelegram(alert: OnAirAlert): string;
/**
 * Template Telegram - Alerte d'anomalie
 */
declare function formatAnomalyAlertTelegram(alert: AnomalyAlert): string;
/**
 * Template Telegram - Fin de service
 */
declare function formatEndOfServiceReportTelegram(report: EndOfServiceReport): string;
export { sendTelegramMessage, formatDailyScheduleTelegram, formatPreparationAlertTelegram, formatOnAirAlertTelegram, formatAnomalyAlertTelegram, formatEndOfServiceReportTelegram, };
//# sourceMappingURL=telegram.d.ts.map