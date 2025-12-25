/**
 * Middleware de sécurité pour Express
 *
 * Ajoute helmet et rate limiting pour protéger l'API
 */
export declare const securityHeaders: (req: import("http").IncomingMessage, res: import("http").ServerResponse, next: (err?: unknown) => void) => void;
/**
 * Rate limiter général pour toutes les routes
 */
export declare const generalLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Rate limiter strict pour l'authentification
 */
export declare const authLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Rate limiter pour les opérations d'écriture
 */
export declare const writeLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Rate limiter pour les exports
 */
export declare const exportLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Configure Express pour faire confiance aux proxies
 * Nécessaire pour obtenir la vraie IP du client derrière un reverse proxy
 */
export declare function setupTrustProxy(app: any): void;
//# sourceMappingURL=security.d.ts.map