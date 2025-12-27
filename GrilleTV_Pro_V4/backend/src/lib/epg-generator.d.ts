/**
 * Générateur d'EPG (Electronic Program Guide) pour vMix
 * Format JSON compatible avec vMix EPG
 */
export interface EPGProgram {
    title: string;
    start: string;
    stop: string;
    description?: string | undefined;
    category?: string | undefined;
    type?: string | undefined;
    status?: string | undefined;
}
export interface EPGChannel {
    id: string;
    name: string;
    displayName: string;
    programs: EPGProgram[];
}
export interface EPGData {
    version: string;
    generatedAt: string;
    channel: EPGChannel;
}
/**
 * Génère l'EPG pour une grille donnée
 * @param gridId ID de la grille
 * @param date Date pour laquelle générer l'EPG (optionnel, par défaut aujourd'hui)
 * @returns EPG au format JSON compatible vMix
 */
export declare function generateEPG(gridId: string, date?: Date): Promise<EPGData>;
/**
 * Génère l'EPG pour une période (plusieurs jours)
 * @param gridId ID de la grille
 * @param startDate Date de début
 * @param endDate Date de fin
 * @returns EPG avec programmes pour tous les jours de la période
 */
export declare function generateEPGForPeriod(gridId: string, startDate: Date, endDate: Date): Promise<EPGData>;
//# sourceMappingURL=epg-generator.d.ts.map