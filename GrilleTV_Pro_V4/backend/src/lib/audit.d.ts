/**
 * Audit Trail - Système de traçabilité complet
 *
 * Enregistre automatiquement toutes les modifications dans la base de données
 * pour traçabilité et conformité
 */
import type { Request } from 'express';
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'PUBLISH' | 'ARCHIVE' | 'STATUS_CHANGE' | 'LOGIN' | 'LOGOUT';
export interface AuditContext {
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
}
export interface AuditData {
    entityType: string;
    entityId: string;
    action: AuditAction;
    before?: any;
    after?: any;
    changes?: any;
    context?: AuditContext;
}
/**
 * Enregistre une entrée d'audit
 */
export declare function logAudit(data: AuditData): Promise<void>;
/**
 * Extrait le contexte depuis une requête Express
 */
export declare function getAuditContext(req: Request): AuditContext;
export declare function auditCreate(entityType: string, entityId: string, entity: any, context: AuditContext): Promise<void>;
export declare function auditUpdate(entityType: string, entityId: string, before: any, after: any, context: AuditContext): Promise<void>;
export declare function auditDelete(entityType: string, entityId: string, entity: any, context: AuditContext): Promise<void>;
export declare function auditStatusChange(entityType: string, entityId: string, before: any, after: any, context: AuditContext): Promise<void>;
export declare function auditPublish(entityType: string, entityId: string, entity: any, context: AuditContext): Promise<void>;
export declare function auditArchive(entityType: string, entityId: string, entity: any, context: AuditContext): Promise<void>;
export declare function auditLogin(userId: string, context: AuditContext): Promise<void>;
export declare function auditLogout(userId: string, context: AuditContext): Promise<void>;
/**
 * Configure Prisma pour enregistrer automatiquement les audits
 * À appeler une fois au démarrage de l'application
 */
export declare function setupPrismaAuditMiddleware(): void;
/**
 * Récupère les logs d'audit pour une entité
 */
export declare function getEntityAuditLogs(entityType: string, entityId: string, limit?: number): Promise<({
    user: {
        id: string;
        email: string;
        displayName: string | null;
    } | null;
} & {
    id: string;
    createdAt: Date;
    action: string;
    userId: string | null;
    entityType: string;
    entityId: string;
    before: import("@prisma/client/runtime/library").JsonValue | null;
    after: import("@prisma/client/runtime/library").JsonValue | null;
    changes: import("@prisma/client/runtime/library").JsonValue | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: import("@prisma/client/runtime/library").JsonValue | null;
})[]>;
/**
 * Récupère les logs d'audit pour un utilisateur
 */
export declare function getUserAuditLogs(userId: string, limit?: number): Promise<({
    user: {
        id: string;
        email: string;
        displayName: string | null;
    } | null;
} & {
    id: string;
    createdAt: Date;
    action: string;
    userId: string | null;
    entityType: string;
    entityId: string;
    before: import("@prisma/client/runtime/library").JsonValue | null;
    after: import("@prisma/client/runtime/library").JsonValue | null;
    changes: import("@prisma/client/runtime/library").JsonValue | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: import("@prisma/client/runtime/library").JsonValue | null;
})[]>;
/**
 * Récupère les logs d'audit récents
 */
export declare function getRecentAuditLogs(limit?: number, entityType?: string): Promise<({
    user: {
        id: string;
        email: string;
        displayName: string | null;
        role: import(".prisma/client").$Enums.Role;
    } | null;
} & {
    id: string;
    createdAt: Date;
    action: string;
    userId: string | null;
    entityType: string;
    entityId: string;
    before: import("@prisma/client/runtime/library").JsonValue | null;
    after: import("@prisma/client/runtime/library").JsonValue | null;
    changes: import("@prisma/client/runtime/library").JsonValue | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: import("@prisma/client/runtime/library").JsonValue | null;
})[]>;
//# sourceMappingURL=audit.d.ts.map