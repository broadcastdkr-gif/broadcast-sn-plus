/**
 * Système de logging pour les alertes
 * Centralise les logs avec formatage et niveaux
 */
export var LogLevel;
(function (LogLevel) {
    LogLevel["DEBUG"] = "DEBUG";
    LogLevel["INFO"] = "INFO";
    LogLevel["WARN"] = "WARN";
    LogLevel["ERROR"] = "ERROR";
})(LogLevel || (LogLevel = {}));
const logs = [];
const MAX_LOGS = 1000; // Garder les 1000 derniers logs en mémoire
/**
 * Log une entrée
 */
function log(level, message, context, error) {
    const entry = {
        timestamp: new Date(),
        level,
        message,
        ...(context && { context }),
        ...(error && { error }),
    };
    logs.push(entry);
    // Limiter la taille du tableau
    if (logs.length > MAX_LOGS) {
        logs.shift();
    }
    // Afficher dans la console selon le niveau
    const timestamp = entry.timestamp.toISOString();
    const contextStr = context ? ` ${JSON.stringify(context)}` : '';
    const errorStr = error ? ` Error: ${error.message}` : '';
    switch (level) {
        case LogLevel.DEBUG:
            console.log(`[${timestamp}] [DEBUG] ${message}${contextStr}${errorStr}`);
            break;
        case LogLevel.INFO:
            console.log(`[${timestamp}] [INFO] ${message}${contextStr}`);
            break;
        case LogLevel.WARN:
            console.warn(`[${timestamp}] [WARN] ${message}${contextStr}${errorStr}`);
            break;
        case LogLevel.ERROR:
            console.error(`[${timestamp}] [ERROR] ${message}${contextStr}${errorStr}`);
            if (error?.stack) {
                console.error(error.stack);
            }
            break;
    }
}
/**
 * Logs publics
 */
export const alertLogger = {
    debug: (message, context) => {
        log(LogLevel.DEBUG, message, context);
    },
    info: (message, context) => {
        log(LogLevel.INFO, message, context);
    },
    warn: (message, context, error) => {
        log(LogLevel.WARN, message, context, error);
    },
    error: (message, context, error) => {
        log(LogLevel.ERROR, message, context, error);
    },
    /**
     * Récupère les logs récents
     */
    getRecentLogs: (limit = 100) => {
        return logs.slice(-limit);
    },
    /**
     * Récupère les logs par niveau
     */
    getLogsByLevel: (level, limit = 100) => {
        return logs.filter(log => log.level === level).slice(-limit);
    },
    /**
     * Nettoie les logs
     */
    clear: () => {
        logs.length = 0;
    },
};
//# sourceMappingURL=logger.js.map