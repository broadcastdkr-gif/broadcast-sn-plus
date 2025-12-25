/**
 * Utilitaires de pagination pour les routes API
 */
/**
 * Parse les paramètres de pagination depuis la query string
 */
export function parsePagination(query) {
    const page = Math.max(1, parseInt(query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10)));
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';
    return { page, limit, sortBy, sortOrder };
}
/**
 * Crée un résultat paginé
 */
export function createPaginatedResult(data, total, params) {
    const totalPages = Math.ceil(total / params.limit);
    return {
        data,
        pagination: {
            page: params.page,
            limit: params.limit,
            total,
            totalPages,
            hasNext: params.page < totalPages,
            hasPrev: params.page > 1
        }
    };
}
/**
 * Calcule le skip pour Prisma
 */
export function getSkip(page, limit) {
    return (page - 1) * limit;
}
//# sourceMappingURL=pagination.js.map