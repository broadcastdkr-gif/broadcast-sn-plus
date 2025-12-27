/**
 * Planificateur d'alertes (cron jobs)
 * Gère l'envoi automatique des alertes selon les horaires configurés
 */
/**
 * Vérifie et envoie les alertes de préparation
 * À appeler toutes les minutes
 */
export declare function checkPreparationAlerts(gridId: string): Promise<void>;
/**
 * Vérifie et envoie les alertes ON AIR
 * À appeler toutes les minutes
 */
export declare function checkOnAirAlerts(gridId: string): Promise<void>;
/**
 * Vérifie et envoie les alertes d'anomalie
 * À appeler toutes les minutes
 */
export declare function checkAnomalyAlerts(gridId: string): Promise<void>;
/**
 * Envoie le programme journalier (matin)
 * À appeler à l'heure configurée (par défaut 04:30)
 */
export declare function scheduleDailyMorning(gridId: string): Promise<void>;
/**
 * Envoie le programme journalier (soir)
 * À appeler à l'heure configurée (par défaut 13:30)
 */
export declare function scheduleDailyEvening(gridId: string): Promise<void>;
/**
 * Envoie le rapport de fin de service
 * À appeler à la fin de la journée (par défaut 23:59)
 */
export declare function scheduleEndOfService(gridId: string): Promise<void>;
//# sourceMappingURL=scheduler.d.ts.map