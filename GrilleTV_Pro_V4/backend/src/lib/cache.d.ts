/**
 * Module de cache Redis (optionnel)
 *
 * Si Redis n'est pas configuré, le cache est désactivé automatiquement
 */
/**
 * Récupère une valeur depuis le cache ou exécute la fonction
 */
export declare function getCached<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T>;
/**
 * Invalide le cache selon un pattern
 */
export declare function invalidateCache(pattern: string): Promise<void>;
/**
 * Vide tout le cache
 */
export declare function clearCache(): Promise<void>;
//# sourceMappingURL=cache.d.ts.map