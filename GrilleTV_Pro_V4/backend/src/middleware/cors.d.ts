/**
 * Middleware CORS sécurisé
 *
 * Restreint les origines autorisées selon la configuration
 */
import cors from 'cors';
/**
 * Middleware CORS sécurisé
 */
export declare const corsMiddleware: (req: cors.CorsRequest, res: {
    statusCode?: number | undefined;
    setHeader(key: string, value: string): any;
    end(): any;
}, next: (err?: any) => any) => void;
//# sourceMappingURL=cors.d.ts.map