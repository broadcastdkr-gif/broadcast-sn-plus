/**
 * Module sécurisé pour la gestion JWT
 *
 * Valide et sécurise la configuration JWT_SECRET
 */
/**
 * Génère un token JWT
 */
export declare function signToken(payload: object, expiresIn?: string | number): string;
/**
 * Vérifie et décode un token JWT
 */
export declare function verifyToken(token: string): any;
/**
 * Décode un token sans vérification (pour debug uniquement)
 */
export declare function decodeToken(token: string): any;
//# sourceMappingURL=jwt.d.ts.map