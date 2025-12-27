/**
 * Application de templates Ramadan à une grille
 */
import type { ApplyTemplateOptions, ApplyTemplateResult } from './types.js';
/**
 * Extrait les flags Ramadan depuis la description
 */
export declare function extractRamadanFlags(description: string | null): any;
/**
 * Applique un template Ramadan à une grille
 */
export declare function applyRamadanTemplate(options: ApplyTemplateOptions): Promise<ApplyTemplateResult>;
/**
 * Applique plusieurs templates selon les jours de la semaine
 */
export declare function applyRamadanTemplatesByWeek(gridId: string, startDate: Date, endDate: Date, userId: string, overwriteExisting?: boolean): Promise<ApplyTemplateResult[]>;
//# sourceMappingURL=apply.d.ts.map