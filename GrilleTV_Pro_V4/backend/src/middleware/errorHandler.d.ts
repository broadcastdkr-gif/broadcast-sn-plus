/**
 * Middleware de gestion d'erreurs centralisé
 */
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors.js';
/**
 * Middleware de gestion d'erreurs
 */
export declare function errorHandler(err: Error | AppError, req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
/**
 * Wrapper pour async handlers (évite try/catch répétitifs)
 */
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=errorHandler.d.ts.map