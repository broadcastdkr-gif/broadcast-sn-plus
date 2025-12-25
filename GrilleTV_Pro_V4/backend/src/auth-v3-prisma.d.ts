/**
 * Authentification V3 avec Prisma et RBAC
 *
 * Remplace auth-v3.js avec support Prisma et permissions granulaires
 */
import type { Request, Response, NextFunction } from 'express';
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
                role: string;
                uid?: string;
            };
        }
    }
}
/**
 * Middleware d'authentification V3 avec Prisma
 */
export declare function ensureAuth(req: Request, res: Response, next: NextFunction): Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Vérifie que l'utilisateur a un des rôles requis (compatibilité)
 */
export declare function requireRole(...roles: string[]): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
/**
 * Vérifie une permission spécifique (nouveau système RBAC)
 */
export declare function requirePermission(resource: string, action: string): (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Vérifie plusieurs permissions (OR)
 */
export declare function requireAnyPermission(permissions: Array<{
    resource: string;
    action: string;
}>): (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
//# sourceMappingURL=auth-v3-prisma.d.ts.map