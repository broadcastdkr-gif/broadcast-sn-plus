/**
 * Serveur Express V4 avec Prisma, RBAC et Audit Trail
 *
 * Remplace server.js avec:
 * - TypeScript
 * - Sécurité renforcée (Helmet, rate limiting)
 * - Support Prisma
 */
import express from 'express';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
// @ts-ignore - api.js est un fichier legacy JS
import api from './api.js';
import apiV3Prisma from './api-v3-prisma.js';
import { securityHeaders, setupTrustProxy, generalLimiter } from './middleware/security.js';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initializePermissions } from './lib/rbac.js';
import prisma from './lib/prisma.js';
import { initAlertSystem } from './alerts/alert-service.js';
dotenv.config();
const app = express();
// Obtenir le chemin du répertoire actuel
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Trust proxy (pour obtenir la vraie IP derrière un reverse proxy)
setupTrustProxy(app);
// Middleware de sécurité
app.use(securityHeaders);
// Body parser
app.use(express.json({ limit: '2mb' }));
// Logging
app.use(morgan('dev'));
// CORS sécurisé
app.use(corsMiddleware);
// Rate limiting global
app.use('/api', generalLimiter);
app.use('/grille/api', generalLimiter); // Support du base path /grille/
// Health check
app.get('/api/health', (req, res) => {
    res.json({
        ok: true,
        ts: Date.now(),
        database: 'connected', // TODO: vérifier la connexion Prisma
        version: '4.0.0'
    });
});
app.get('/grille/api/health', (req, res) => {
    res.json({
        ok: true,
        ts: Date.now(),
        database: 'connected',
        version: '4.0.0'
    });
});
// Routes API (support des deux chemins pour compatibilité)
app.use('/api', api); // API V2 (compatibilité)
app.use('/api/v3', apiV3Prisma); // API V3 avec Prisma
app.use('/grille/api', api); // API V2 avec base path /grille/
app.use('/grille/api/v3', apiV3Prisma); // API V3 avec base path /grille/
// Servir les fichiers statiques du frontend (après les routes API)
const frontendDistPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDistPath));
// Pour toutes les routes non-API, servir index.html (SPA)
app.get('*', (req, res, next) => {
    // Ne pas intercepter les routes API
    if (req.path.startsWith('/api') || req.path.startsWith('/grille/api')) {
        return next();
    }
    // Servir index.html pour le routing côté client
    res.sendFile(path.join(frontendDistPath, 'index.html'));
});
// Gestion des erreurs (doit être le dernier middleware)
app.use(errorHandler);
// Initialisation au démarrage
async function initialize() {
    try {
        // Vérifier la connexion Prisma
        await prisma.$connect();
        console.log('✅ Connexion PostgreSQL établie');
        // Initialiser les permissions RBAC (seulement si nécessaire)
        const permissionCount = await prisma.permission.count();
        if (permissionCount === 0) {
            console.log('🔐 Initialisation des permissions RBAC...');
            await initializePermissions();
            console.log('✅ Permissions RBAC initialisées');
        }
        // Initialiser le système d'alertes broadcast
        try {
            initAlertSystem();
            console.log('✅ Système d\'alertes broadcast initialisé');
        }
        catch (error) {
            console.error('⚠️ Erreur initialisation alertes:', error.message);
            // Ne pas bloquer le démarrage si les alertes échouent
        }
        const port = process.env.PORT || 4000;
        app.listen(port, () => {
            console.log(`✅ API démarrée sur http://localhost:${port}`);
            console.log(`   - API V2: /api/*`);
            console.log(`   - API V3: /api/v3/*`);
            console.log(`   - Health: /api/health`);
        });
    }
    catch (error) {
        console.error('❌ Erreur initialisation:', error);
        process.exit(1);
    }
}
// Gestion propre de l'arrêt
process.on('SIGINT', async () => {
    console.log('\n🛑 Arrêt du serveur...');
    await prisma.$disconnect();
    process.exit(0);
});
process.on('SIGTERM', async () => {
    console.log('\n🛑 Arrêt du serveur...');
    await prisma.$disconnect();
    process.exit(0);
});
// Démarrer le serveur (seulement si pas en mode test)
if (process.env.NODE_ENV !== 'test') {
    initialize();
}
export default app;
//# sourceMappingURL=server.js.map