/**
 * Module principal d'alertes broadcast
 * Système d'alertes professionnelles pour GrilleTV Pro
 */
/**
 * 1. PROGRAMME JOURNALIER AUTOMATIQUE
 * Génère et envoie le programme du jour (matin/soir)
 */
export declare function sendDailySchedule(gridId: string, period: 'MORNING' | 'EVENING'): Promise<boolean>;
/**
 * 2. ALERTES DE PRÉPARATION
 * Envoie une alerte avant la diffusion d'un programme
 */
export declare function sendPreparationAlert(programId: string): Promise<boolean>;
/**
 * 3. ALERTES ON AIR
 * Envoie une alerte lorsqu'un programme passe à ON_AIR
 */
export declare function sendOnAirAlert(programId: string): Promise<boolean>;
/**
 * 4. ALERTES D'ANOMALIE
 * Envoie une alerte en cas d'anomalie détectée
 */
export declare function sendAnomalyAlert(programId: string, anomalyType: 'NOT_STARTED' | 'DELAYED' | 'OVERRUN' | 'SKIPPED' | 'MANUAL_OVERRIDE', expectedTime?: string, actualTime?: string): Promise<boolean>;
/**
 * 5. FIN DE SERVICE
 * Génère et envoie le résumé de fin de service
 */
export declare function sendEndOfServiceReport(gridId: string, date?: Date): Promise<boolean>;
//# sourceMappingURL=index.d.ts.map