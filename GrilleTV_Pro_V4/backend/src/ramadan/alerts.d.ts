/**
 * Intégration des templates Ramadan avec le système d'alertes
 * Enrichit les messages Telegram/Email avec les flags Ramadan
 */
import type { Program } from '../alerts/types.js';
/**
 * Vérifie si un programme est un programme Ramadan
 */
export declare function isRamadanProgram(program: Program): boolean;
/**
 * Vérifie si un programme est critique (Iftar, Tarawih, Suhur)
 */
export declare function isCriticalProgram(program: Program): boolean;
/**
 * Vérifie si un programme est un événement (plateaux, directs)
 */
export declare function isEventProgram(program: Program): boolean;
/**
 * Vérifie si un programme est commercial
 */
export declare function isCommercialProgram(program: Program): boolean;
/**
 * Enrichit un message Telegram avec les badges Ramadan
 */
export declare function enrichTelegramMessage(message: string, program: Program): string;
/**
 * Enrichit un message Email avec les badges Ramadan
 */
export declare function enrichEmailMessage(html: string, program: Program): string;
/**
 * Formate un programme Ramadan pour Telegram (format spécial)
 */
export declare function formatRamadanProgramTelegram(program: Program): string;
/**
 * Formate un bloc de programmes Ramadan pour Telegram
 */
export declare function formatRamadanScheduleTelegram(programs: Program[], period: 'MORNING' | 'EVENING', date: Date): string;
//# sourceMappingURL=alerts.d.ts.map