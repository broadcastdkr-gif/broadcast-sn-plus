/**
 * Configuration du système d'alertes broadcast
 */
export interface AlertConfig {
    telegram: {
        enabled: boolean;
        botToken: string | null;
        chatId: string | null;
    };
    email: {
        enabled: boolean;
        smtpHost: string | null;
        smtpPort: number | null;
        smtpUser: string | null;
        smtpPassword: string | null;
        fromEmail: string | null;
        toEmails: string[];
    };
    schedules: {
        dailyMorning: string;
        dailyEvening: string;
    };
    preparationAlerts: {
        direct: number;
        commercial: number;
        special: number;
    };
}
/**
 * Charge la configuration depuis les variables d'environnement
 */
export declare function loadAlertConfig(): AlertConfig;
//# sourceMappingURL=config.d.ts.map