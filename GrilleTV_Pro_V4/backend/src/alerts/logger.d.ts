/**
 * Système de logging pour les alertes
 * Centralise les logs avec formatage et niveaux
 */
export declare enum LogLevel {
    DEBUG = "DEBUG",
    INFO = "INFO",
    WARN = "WARN",
    ERROR = "ERROR"
}
interface LogEntry {
    timestamp: Date;
    level: LogLevel;
    message: string;
    context?: Record<string, any>;
    error?: Error;
}
/**
 * Logs publics
 */
export declare const alertLogger: {
    debug: (message: string, context?: Record<string, any>) => void;
    info: (message: string, context?: Record<string, any>) => void;
    warn: (message: string, context?: Record<string, any>, error?: Error) => void;
    error: (message: string, context?: Record<string, any>, error?: Error) => void;
    /**
     * Récupère les logs récents
     */
    getRecentLogs: (limit?: number) => LogEntry[];
    /**
     * Récupère les logs par niveau
     */
    getLogsByLevel: (level: LogLevel, limit?: number) => LogEntry[];
    /**
     * Nettoie les logs
     */
    clear: () => void;
};
export {};
//# sourceMappingURL=logger.d.ts.map