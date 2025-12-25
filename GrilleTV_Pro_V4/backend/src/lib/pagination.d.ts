/**
 * Utilitaires de pagination pour les routes API
 */
export interface PaginationParams {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
export interface PaginatedResult<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}
/**
 * Parse les paramètres de pagination depuis la query string
 */
export declare function parsePagination(query: any): PaginationParams;
/**
 * Crée un résultat paginé
 */
export declare function createPaginatedResult<T>(data: T[], total: number, params: PaginationParams): PaginatedResult<T>;
/**
 * Calcule le skip pour Prisma
 */
export declare function getSkip(page: number, limit: number): number;
//# sourceMappingURL=pagination.d.ts.map