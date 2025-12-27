/**
 * RBAC (Role-Based Access Control) avancé avec permissions granulaires
 *
 * Système de permissions basé sur le modèle Role/Permission/RolePermission
 * Permet des permissions fines par ressource et action
 */
import { Role } from '@prisma/client';
import type { Request, Response, NextFunction } from 'express';
export interface PermissionCheck {
    resource: string;
    action: string;
}
export interface Permission {
    resource: string;
    action: string;
}
export interface UserWithPermissions {
    id: string;
    email: string;
    role: Role;
    permissions?: Permission[];
}
/**
 * Initialise les permissions par défaut dans la base de données
 * À appeler au démarrage de l'application ou via un script de migration
 */
export declare function initializePermissions(): Promise<void>;
/**
 * Vérifie si un utilisateur a une permission spécifique
 */
export declare function hasPermission(userId: string, resource: string, action: string): Promise<boolean>;
/**
 * Récupère toutes les permissions d'un utilisateur
 */
export declare function getUserPermissions(userId: string): Promise<string[]>;
/**
 * Middleware pour vérifier une permission spécifique
 * Usage: router.post('/programs', checkPermission('program:create'), handler)
 */
export declare function checkPermission(resource: string, action: string): (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Middleware pour vérifier plusieurs permissions (OR)
 * Usage: checkAnyPermission(['program:create', 'program:update'])
 */
export declare function checkAnyPermission(permissions: PermissionCheck[]): (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
/**
 * Middleware pour vérifier toutes les permissions (AND)
 */
export declare function checkAllPermissions(permissions: PermissionCheck[]): (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Vérifie si un utilisateur peut modifier une ressource
 * (créateur ou admin)
 */
export declare function canModifyResource(userId: string, resourceType: string, resourceId: string, createdByField?: string): Promise<boolean>;
//# sourceMappingURL=rbac.d.ts.map