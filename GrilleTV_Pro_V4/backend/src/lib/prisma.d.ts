/**
 * Client Prisma singleton
 *
 * Utilise un pattern singleton pour éviter la création de multiples instances
 * du client Prisma, ce qui peut causer des problèmes de connexion
 */
import { PrismaClient } from '@prisma/client';
declare global {
    var prisma: PrismaClient | undefined;
}
export declare const prisma: PrismaClient<import(".prisma/client").Prisma.PrismaClientOptions, never, import("@prisma/client/runtime/library").DefaultArgs>;
export default prisma;
//# sourceMappingURL=prisma.d.ts.map