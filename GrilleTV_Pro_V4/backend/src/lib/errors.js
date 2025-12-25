/**
 * Classes d'erreurs personnalisées pour une gestion centralisée
 */
export class AppError extends Error {
    statusCode;
    message;
    code;
    details;
    constructor(statusCode, message, code, details) {
        super(message);
        this.statusCode = statusCode;
        this.message = message;
        this.code = code;
        this.details = details;
        this.name = 'AppError';
        Error.captureStackTrace(this, this.constructor);
    }
}
export class ValidationError extends AppError {
    constructor(message, details) {
        super(400, message, 'VALIDATION_ERROR', details);
    }
}
export class NotFoundError extends AppError {
    constructor(resource, id) {
        super(404, `${resource} non trouvé${id ? `: ${id}` : ''}`, 'NOT_FOUND', { resource, id });
    }
}
export class UnauthorizedError extends AppError {
    constructor(message = 'Non autorisé') {
        super(401, message, 'UNAUTHORIZED');
    }
}
export class ForbiddenError extends AppError {
    constructor(message = 'Accès refusé') {
        super(403, message, 'FORBIDDEN');
    }
}
export class ConflictError extends AppError {
    constructor(message, details) {
        super(409, message, 'CONFLICT', details);
    }
}
export class InternalServerError extends AppError {
    constructor(message = 'Erreur serveur interne', details) {
        super(500, message, 'INTERNAL_ERROR', details);
    }
}
//# sourceMappingURL=errors.js.map