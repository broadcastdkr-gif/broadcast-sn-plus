/**
 * Service de génération automatique d'EPG
 * Génère automatiquement l'EPG lorsqu'une grille est modifiée
 */
/**
 * Génère automatiquement l'EPG pour une grille et le sauvegarde
 * @param gridId ID de la grille
 */
export declare function autoGenerateEPG(gridId: string): Promise<string | null>;
/**
 * Génère l'EPG pour toutes les grilles actives
 */
export declare function autoGenerateEPGForAllActiveGrids(): Promise<void>;
/**
 * Obtient le chemin du dernier EPG généré pour une grille
 */
export declare function getLatestEPGPath(gridId: string): string | null;
//# sourceMappingURL=epg-auto-generator.d.ts.map