/**
 * Middlewares de validation pour les routes API
 *
 * Utilise express-validator pour valider et nettoyer les entrées utilisateur
 */
import type { Request, Response, NextFunction } from 'express';
/**
 * Middleware pour gérer les erreurs de validation
 */
export declare function handleValidationErrors(req: Request, res: Response, next: NextFunction): void;
export declare const validateGridId: import("express-validator").ValidationChain[];
export declare const validateProgramId: import("express-validator").ValidationChain[];
export declare const validateGridIdParam: import("express-validator").ValidationChain[];
export declare const validateCreateGrid: import("express-validator").ValidationChain[];
export declare const validateUpdateGrid: import("express-validator").ValidationChain[];
export declare const validateCreateProgram: import("express-validator").ValidationChain[];
export declare const validateUpdateProgram: import("express-validator").ValidationChain[];
export declare const validateProgramStatus: import("express-validator").ValidationChain[];
export declare const validateCreateIncident: import("express-validator").ValidationChain[];
export declare const validateCreateDeviation: import("express-validator").ValidationChain[];
export declare const validateCreateAdLog: import("express-validator").ValidationChain[];
export declare const validateCreateShiftLog: import("express-validator").ValidationChain[];
export declare const validateCreateNotificationRule: import("express-validator").ValidationChain[];
//# sourceMappingURL=validation.d.ts.map