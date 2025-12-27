/**
 * API V3 avec Prisma, RBAC et Audit Trail
 *
 * Remplace api-v3.js avec:
 * - Prisma comme source de vérité
 * - RBAC avancé avec permissions granulaires
 * - Audit trail automatique
 * - Sécurité renforcée (rate limiting)
 */
import { Router } from 'express';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';
import prisma from './lib/prisma.js';
import * as store from './store-v3-prisma.js';
import { signToken } from './lib/jwt.js';
import { ensureAuth, requireRole, requirePermission, requireAnyPermission } from './auth-v3-prisma.js';
import { auditCreate, auditUpdate, auditDelete, auditPublish, auditArchive, auditStatusChange, getAuditContext } from './lib/audit.js';
// @ts-ignore - telegram-notifier.js est un fichier legacy JS
import { notifyTelegram } from './telegram-notifier.js';
// Système d'alertes broadcast
import { sendOnAirAlert, sendAnomalyAlert } from './alerts/index.js';
import { generalLimiter, authLimiter, writeLimiter } from './middleware/security.js';
import { asyncHandler } from './middleware/errorHandler.js';
import { validateCreateGrid, validateUpdateGrid, validateGridIdParam, validateCreateProgram, validateUpdateProgram, validateProgramStatus, validateCreateIncident, validateCreateDeviation, validateCreateAdLog, validateCreateShiftLog, validateCreateNotificationRule, handleValidationErrors } from './middleware/validation.js';
import { parsePagination, createPaginatedResult, getSkip } from './lib/pagination.js';
import { getCached, invalidateCache } from './lib/cache.js';
import { calculateOnAirStatusForPrograms, mapOpStatusToFrontend } from './lib/onAirCalculator.js';
// Helper pour valider les paramètres
function requireParam(param, name) {
    if (!param) {
        throw new Error(`${name} requis`);
    }
    return param;
}
const router = Router();
// ============================================
// AUTH - Endpoint pour obtenir un JWT depuis Firebase token
// ============================================
router.post('/auth/login', authLimiter, async (req, res) => {
    const { firebaseToken, email, uid } = req.body;
    if (!email && !uid) {
        return res.status(400).json({ error: 'Email ou UID requis' });
    }
    try {
        // Créer ou récupérer l'utilisateur
        let user = await prisma.user.findUnique({
            where: { email }
        });
        if (!user) {
            // Créer un nouvel utilisateur avec rôle par défaut
            user = await prisma.user.create({
                data: {
                    email,
                    displayName: email,
                    role: 'PROGRAMMER', // Rôle par défaut
                    isActive: true
                }
            });
        }
        // Générer un JWT
        const token = signToken({
            email: user.email,
            uid: user.id,
            role: user.role,
        });
        res.json({ token, user: { email: user.email, role: user.role, id: user.id } });
    }
    catch (error) {
        console.error('Erreur auth:', error);
        res.status(500).json({ error: 'Erreur authentification' });
    }
});
// ============================================
// AUTH FIREBASE - Endpoint pour authentification Google/Firebase
// ============================================
router.post('/auth/firebase-login', authLimiter, async (req, res) => {
    const { idToken, email, displayName, uid } = req.body;
    if (!email && !uid) {
        return res.status(400).json({ error: 'Email ou UID requis' });
    }
    // Note: En production, il faudrait vérifier le idToken avec Firebase Admin SDK
    // Pour l'instant, on fait confiance au client (acceptable pour le développement)
    // TODO: Implémenter la vérification du token avec Firebase Admin SDK
    try {
        // Créer ou récupérer l'utilisateur
        let user = await prisma.user.findUnique({
            where: { email }
        });
        if (!user) {
            // Créer un nouvel utilisateur avec rôle par défaut
            user = await prisma.user.create({
                data: {
                    email,
                    displayName: displayName || email,
                    role: 'PROGRAMMER', // Rôle par défaut
                    isActive: true
                }
            });
        }
        else {
            // Mettre à jour le displayName si fourni et différent
            if (displayName && typeof displayName === 'string' && user.displayName !== displayName) {
                user = await prisma.user.update({
                    where: { id: user.id },
                    // @ts-ignore - displayName est vérifié comme string ci-dessus
                    data: { displayName }
                });
            }
        }
        // Générer un JWT
        const token = signToken({
            email: user.email,
            uid: user.id,
            role: user.role,
        });
        res.json({
            token,
            user: {
                email: user.email,
                displayName: user.displayName || user.email,
                role: user.role,
                id: user.id
            }
        });
    }
    catch (error) {
        console.error('Erreur auth Firebase:', error);
        res.status(500).json({ error: 'Erreur authentification Firebase' });
    }
});
// ============================================
// AUTH LOCAL - Endpoint pour authentification locale (email/password)
// ============================================
router.post('/auth/local-login', authLimiter, async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email et mot de passe requis' });
    }
    try {
        // Récupérer l'utilisateur depuis Prisma
        const user = await prisma.user.findUnique({
            where: { email }
        });
        if (!user || !user.isActive) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }
        // Vérifier si l'utilisateur a un mot de passe (authentification locale)
        if (!user.passwordHash) {
            return res.status(401).json({ error: 'Cet utilisateur n\'a pas de mot de passe local. Utilisez Firebase Auth.' });
        }
        // Vérifier le mot de passe
        const passwordMatch = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }
        // Note: lastLoginAt n'est pas dans le modèle User actuel
        // await prisma.user.update({
        //   where: { id: user.id },
        //   data: { lastLoginAt: new Date() }
        // })
        // Générer un JWT
        const token = signToken({
            email: user.email,
            uid: user.id,
            role: user.role,
        });
        res.json({
            token,
            user: {
                email: user.email,
                displayName: user.displayName || user.email,
                role: user.role,
                id: user.id
            }
        });
    }
    catch (error) {
        console.error('Erreur auth locale:', error);
        res.status(500).json({ error: 'Erreur authentification' });
    }
});
// ============================================
// GRIDS
// ============================================
router.get('/grids', generalLimiter, ensureAuth, requirePermission('grid', 'read'), asyncHandler(async (req, res) => {
    const grids = await store.getGrids();
    res.json(grids);
}));
router.get('/grids/:id', generalLimiter, ensureAuth, requirePermission('grid', 'read'), async (req, res) => {
    const gridId = requireParam(req.params.id, "ID");
    if (!gridId)
        return res.status(400).json({ error: 'ID de grille requis' });
    const grid = await store.getGrid(gridId);
    if (!grid)
        return res.status(404).json({ error: 'Grille non trouvée' });
    res.json(grid);
});
router.post('/grids', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'create'), validateCreateGrid, handleValidationErrors, asyncHandler(async (req, res) => {
    const grid = {
        id: nanoid(),
        ...req.body,
        status: req.body.status || 'DRAFT',
        createdBy: req.user.id,
    };
    const saved = await store.saveGrid(grid);
    // Audit trail
    await auditCreate('Grid', saved.id, saved, getAuditContext(req));
    await notifyTelegram('GRID_CREATED', { grid: saved });
    // Invalider le cache des grilles
    await invalidateCache('grids:*');
    res.json(saved);
}));
router.put('/grids/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'update'), validateUpdateGrid, handleValidationErrors, asyncHandler(async (req, res) => {
    const gridId = requireParam(req.params.id, 'ID de grille');
    const existing = await store.getGrid(gridId);
    if (!existing)
        return res.status(404).json({ error: 'Grille non trouvée' });
    const before = { ...existing };
    const grid = { ...existing, ...req.body, id: gridId, createdBy: existing.createdBy };
    const after = await store.saveGrid(grid);
    // Audit trail
    await auditUpdate('Grid', gridId, before, after, getAuditContext(req));
    await notifyTelegram('GRID_UPDATED', { grid: after });
    res.json(after);
}));
router.post('/grids/:id/publish', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'publish'), async (req, res) => {
    try {
        const gridId = requireParam(req.params.id, 'ID de grille');
        const existing = await store.getGrid(gridId);
        if (!existing)
            return res.status(404).json({ error: 'Grille non trouvée' });
        const before = { ...existing };
        const grid = { ...existing, status: 'PUBLISHED', publishedAt: new Date().toISOString() };
        const after = await store.saveGrid(grid);
        // Audit trail
        await auditPublish('Grid', gridId, after, getAuditContext(req));
        await notifyTelegram('GRID_PUBLISHED', { grid: after });
        res.json(after);
    }
    catch (error) {
        console.error('Erreur publication grille:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/grids/:id/archive', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'archive'), async (req, res) => {
    try {
        const gridId = requireParam(req.params.id, 'ID de grille');
        const existing = await store.getGrid(gridId);
        if (!existing)
            return res.status(404).json({ error: 'Grille non trouvée' });
        const before = { ...existing };
        const grid = { ...existing, status: 'ARCHIVED', archivedAt: new Date().toISOString() };
        const after = await store.saveGrid(grid);
        // Audit trail
        await auditArchive('Grid', gridId, after, getAuditContext(req));
        res.json(after);
    }
    catch (error) {
        console.error('Erreur archivage grille:', error);
        res.status(500).json({ error: error.message });
    }
});
router.delete('/grids/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'delete'), async (req, res) => {
    try {
        const gridId = requireParam(req.params.id, 'ID de grille');
        const existing = await store.getGrid(gridId);
        if (!existing)
            return res.status(404).json({ error: 'Grille non trouvée' });
        await store.deleteGrid(gridId);
        // Audit trail
        await auditDelete('Grid', gridId, existing, getAuditContext(req));
        res.json({ ok: true });
    }
    catch (error) {
        console.error('Erreur suppression grille:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/grids/import', generalLimiter, writeLimiter, ensureAuth, requirePermission('grid', 'create'), async (req, res) => {
    try {
        const { grid, programs = [] } = req.body;
        if (!grid || !grid.id) {
            return res.status(400).json({ error: 'Format invalide : propriété "grid" requise' });
        }
        // Vérifier si la grille existe
        const existing = await store.getGrid(grid.id);
        if (existing && !req.body.overwrite) {
            return res.status(409).json({ error: 'Grille existe déjà. Utilisez overwrite: true' });
        }
        // Sauvegarder la grille
        const gridToSave = {
            ...grid,
            createdBy: req.user.id,
            status: grid.status || 'DRAFT'
        };
        const savedGrid = await store.saveGrid(gridToSave);
        // Audit trail
        await auditCreate('Grid', savedGrid.id, savedGrid, getAuditContext(req));
        // Importer les programmes
        let imported = 0;
        let skipped = 0;
        for (const program of programs) {
            const existing = await store.getProgram(program.id);
            if (existing && !req.body.overwrite) {
                skipped++;
                continue;
            }
            const programToSave = {
                ...program,
                id: program.id || nanoid(),
                gridId: grid.id,
                startTime: program.startTime || program.start,
                endTime: program.endTime || program.end,
                durationMin: program.durationMin || program.duration,
                type: program.type || program.typeDiffusion || 'PAD',
                opStatus: program.opStatus || 'PLANNED',
                adsRequired: program.adsRequired || false,
                createdBy: req.user.id,
            };
            const saved = await store.saveProgram(programToSave);
            // Audit trail
            await auditCreate('Program', saved.id, saved, getAuditContext(req));
            imported++;
        }
        await notifyTelegram('GRID_IMPORTED', { grid: savedGrid, imported, skipped });
        res.json({
            ok: true,
            grid: savedGrid,
            programs: { imported, skipped, total: programs.length },
        });
    }
    catch (error) {
        console.error('Erreur import grille:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// PROGRAMS
// ============================================
router.get('/grids/:gridId/programs', generalLimiter, ensureAuth, requirePermission('program', 'read'), asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    // Utiliser le cache si disponible
    const cacheKey = `programs:grid:${requireParam(req.params.gridId, "ID de grille")}:page:${pagination.page}:limit:${pagination.limit}`;
    const result = await getCached(cacheKey, async () => {
        const programs = await store.getPrograms(requireParam(req.params.gridId, "ID de grille"));
        // Calculer automatiquement le statut ON_AIR pour chaque programme
        const programsWithOnAir = calculateOnAirStatusForPrograms(programs.map((p) => ({
            startTime: p.startTime,
            endTime: p.endTime,
            days: p.days,
            opStatus: p.opStatus
        })));
        // Mapper les statuts Prisma vers les statuts frontend et mettre à jour
        const programsWithCalculatedStatus = programs.map((p, index) => {
            const calculated = programsWithOnAir[index];
            if (!calculated) {
                return p;
            }
            // Si le statut calculé est différent du statut actuel, le mettre à jour
            // (sauf si c'est un override manuel par ADMIN - à gérer côté frontend)
            const shouldUpdate = calculated.calculatedOpStatus !== p.opStatus;
            return {
                ...p,
                opStatus: shouldUpdate ? calculated.calculatedOpStatus : p.opStatus,
                // Ajouter le statut frontend pour compatibilité
                opStatusFrontend: mapOpStatusToFrontend(shouldUpdate ? calculated.calculatedOpStatus : p.opStatus)
            };
        });
        return {
            data: programsWithCalculatedStatus,
            total: programsWithCalculatedStatus.length
        };
    }, 60 // Cache 1 minute (plus court pour refléter les changements ON_AIR en temps réel)
    );
    // Paginer les résultats
    const skip = getSkip(pagination.page, pagination.limit);
    const paginatedData = result.data.slice(skip, skip + pagination.limit);
    res.json(createPaginatedResult(paginatedData, result.total, pagination));
}));
router.get('/programs/:id', generalLimiter, ensureAuth, requirePermission('program', 'read'), async (req, res) => {
    try {
        const program = await store.getProgram(requireParam(req.params.id, "ID"));
        if (!program)
            return res.status(404).json({ error: 'Programme non trouvé' });
        res.json(program);
    }
    catch (error) {
        console.error('Erreur programme:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/grids/:gridId/programs', generalLimiter, writeLimiter, ensureAuth, requirePermission('program', 'create'), validateCreateProgram, handleValidationErrors, asyncHandler(async (req, res) => {
    const gridId = requireParam(req.params.gridId, "ID de grille");
    console.error('[BACKEND] 📤 Création programme - Données reçues:', JSON.stringify({
        gridId,
        title: req.body.title,
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        days: req.body.days,
        daysType: typeof req.body.days?.[0],
        userId: req.user.id
    }));
    const program = {
        id: nanoid(),
        gridId,
        opStatus: 'DRAFT', // Utiliser DRAFT (valeur Prisma) au lieu de PLANNED
        adsRequired: false,
        createdBy: req.user.id,
        ...req.body,
    };
    console.error('[BACKEND] 💾 Sauvegarde programme dans Prisma:', JSON.stringify({
        id: program.id,
        title: program.title,
        gridId: program.gridId,
        startTime: program.startTime,
        endTime: program.endTime,
        days: program.days
    }));
    try {
        const saved = await store.saveProgram(program);
        console.error('[BACKEND] ✅ Programme sauvegardé avec succès:', JSON.stringify({
            id: saved.id,
            title: saved.title,
            gridId: saved.gridId
        }));
        // Audit trail
        await auditCreate('Program', saved.id, saved, getAuditContext(req));
        await notifyTelegram('PROGRAM_CREATED', { program: saved });
        // Invalider le cache des programmes
        await invalidateCache(`programs:grid:${gridId}:*`);
        // Génération automatique EPG
        const { autoGenerateEPG } = await import('./lib/epg-auto-generator.js');
        autoGenerateEPG(gridId).catch((error) => {
            console.error('❌ Erreur génération automatique EPG:', error.message);
        });
        console.error('[BACKEND] 📤 Envoi réponse au frontend:', JSON.stringify({
            id: saved.id,
            title: saved.title
        }));
        res.json(saved);
    }
    catch (error) {
        console.error('[BACKEND] ❌ Erreur lors de la sauvegarde du programme:', error);
        console.error('[BACKEND] ❌ Détails de l\'erreur:', JSON.stringify({
            message: error.message,
            code: error.code,
            stack: error.stack
        }));
        throw error;
    }
}));
router.put('/programs/:id', generalLimiter, writeLimiter, ensureAuth, requireAnyPermission([
    { resource: 'program', action: 'update' },
    { resource: 'program', action: 'status' }
]), validateUpdateProgram, handleValidationErrors, asyncHandler(async (req, res) => {
    const programId = requireParam(req.params.id, "ID");
    console.error('[BACKEND] 📝 Mise à jour programme - Données reçues:', {
        programId,
        title: req.body.title,
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        days: req.body.days,
        userId: req.user.id
    });
    const existing = await store.getProgram(programId);
    if (!existing) {
        console.error('[BACKEND] ❌ Programme non trouvé:', programId);
        return res.status(404).json({ error: 'Programme non trouvé' });
    }
    const before = { ...existing };
    const program = { ...existing, ...req.body, id: programId, createdBy: existing.createdBy };
    console.error('[BACKEND] 💾 Sauvegarde programme dans Prisma:', {
        id: program.id,
        title: program.title,
        gridId: program.gridId
    });
    const after = await store.saveProgram(program);
    console.error('[BACKEND] ✅ Programme mis à jour avec succès:', {
        id: after.id,
        title: after.title,
        gridId: after.gridId
    });
    const statusChanged = before.opStatus !== after.opStatus;
    // Invalider le cache pour cette grille
    await invalidateCache(`programs:grid:${after.gridId}:*`);
    // Audit trail
    if (statusChanged) {
        await auditStatusChange('Program', programId, before, after, getAuditContext(req));
        await notifyTelegram('PROGRAM_STATUS_CHANGED', { program: after, oldStatus: before.opStatus });
        // Alertes broadcast selon le nouveau statut
        if (after.opStatus === 'AIRED' && before.opStatus !== 'AIRED') {
            // Programme vient de passer à ON AIR
            sendOnAirAlert(programId).catch((error) => {
                console.error('❌ Erreur alerte ON AIR:', error.message);
            });
        }
        else if (after.opStatus === 'DELAYED') {
            // Programme en retard
            sendAnomalyAlert(programId, 'DELAYED', after.startTime).catch((error) => {
                console.error('❌ Erreur alerte anomalie:', error.message);
            });
        }
        else if (after.opStatus === 'OVERRUN') {
            // Programme dépasse son horaire
            sendAnomalyAlert(programId, 'OVERRUN', after.endTime).catch((error) => {
                console.error('❌ Erreur alerte anomalie:', error.message);
            });
        }
        else if (after.opStatus === 'SKIPPED') {
            // Programme sauté
            sendAnomalyAlert(programId, 'SKIPPED', after.startTime).catch((error) => {
                console.error('❌ Erreur alerte anomalie:', error.message);
            });
        }
        else if (after.opStatus === 'MANUAL_OVERRIDE') {
            // Override manuel
            sendAnomalyAlert(programId, 'MANUAL_OVERRIDE', after.startTime).catch((error) => {
                console.error('❌ Erreur alerte anomalie:', error.message);
            });
        }
    }
    else {
        await auditUpdate('Program', programId, before, after, getAuditContext(req));
        await notifyTelegram('PROGRAM_UPDATED', { program: after });
    }
    // Génération automatique EPG
    const { autoGenerateEPG } = await import('./lib/epg-auto-generator.js');
    autoGenerateEPG(after.gridId).catch((error) => {
        console.error('❌ Erreur génération automatique EPG:', error.message);
    });
    console.error('[BACKEND] 📤 Envoi réponse mise à jour:', {
        id: after.id,
        title: after.title
    });
    res.json(after);
}));
router.post('/programs/:id/status', generalLimiter, writeLimiter, ensureAuth, requirePermission('program', 'status'), validateProgramStatus, handleValidationErrors, asyncHandler(async (req, res) => {
    const existing = await store.getProgram(requireParam(req.params.id, "ID"));
    if (!existing)
        return res.status(404).json({ error: 'Programme non trouvé' });
    const before = { ...existing };
    const program = { ...existing, opStatus: req.body.opStatus };
    const after = await store.saveProgram(program);
    // Audit trail
    await auditStatusChange('Program', requireParam(req.params.id, "ID"), before, after, getAuditContext(req));
    await notifyTelegram('PROGRAM_STATUS_CHANGED', { program: after, oldStatus: before.opStatus });
    // Alertes broadcast selon le nouveau statut
    const programId = requireParam(req.params.id, "ID");
    if (after.opStatus === 'AIRED' && before.opStatus !== 'AIRED') {
        // Programme vient de passer à ON AIR
        sendOnAirAlert(programId).catch((error) => {
            console.error('❌ Erreur alerte ON AIR:', error.message);
        });
    }
    else if (after.opStatus === 'DELAYED') {
        sendAnomalyAlert(programId, 'DELAYED', after.startTime).catch((error) => {
            console.error('❌ Erreur alerte anomalie:', error.message);
        });
    }
    else if (after.opStatus === 'OVERRUN') {
        sendAnomalyAlert(programId, 'OVERRUN', after.endTime).catch((error) => {
            console.error('❌ Erreur alerte anomalie:', error.message);
        });
    }
    else if (after.opStatus === 'SKIPPED') {
        sendAnomalyAlert(programId, 'SKIPPED', after.startTime).catch((error) => {
            console.error('❌ Erreur alerte anomalie:', error.message);
        });
    }
    else if (after.opStatus === 'MANUAL_OVERRIDE') {
        sendAnomalyAlert(programId, 'MANUAL_OVERRIDE', after.startTime).catch((error) => {
            console.error('❌ Erreur alerte anomalie:', error.message);
        });
    }
    res.json(after);
}));
router.delete('/programs/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('program', 'delete'), async (req, res) => {
    try {
        const existing = await store.getProgram(requireParam(req.params.id, "ID"));
        if (!existing)
            return res.status(404).json({ error: 'Programme non trouvé' });
        await store.deleteProgram(requireParam(req.params.id, "ID"));
        // Audit trail
        await auditDelete('Program', requireParam(req.params.id, "ID"), existing, getAuditContext(req));
        await notifyTelegram('PROGRAM_DELETED', { programId: requireParam(req.params.id, "ID") });
        // Génération automatique EPG
        const { autoGenerateEPG } = await import('./lib/epg-auto-generator.js');
        autoGenerateEPG(existing.gridId).catch((error) => {
            console.error('❌ Erreur génération automatique EPG:', error.message);
        });
        res.json({ ok: true });
    }
    catch (error) {
        console.error('Erreur suppression programme:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// INCIDENTS
// ============================================
router.get('/grids/:gridId/incidents', generalLimiter, ensureAuth, requirePermission('incident', 'read'), async (req, res) => {
    try {
        const incidents = await store.getIncidents(requireParam(req.params.gridId, "ID de grille"));
        res.json(incidents);
    }
    catch (error) {
        console.error('Erreur liste incidents:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/incidents', generalLimiter, writeLimiter, ensureAuth, requirePermission('incident', 'create'), validateCreateIncident, handleValidationErrors, asyncHandler(async (req, res) => {
    const incident = {
        id: nanoid(),
        status: 'OPEN',
        severity: req.body.severity || 'MINOR',
        createdBy: req.user.id,
        ...req.body,
    };
    const saved = await store.saveIncident(incident);
    // Audit trail
    await auditCreate('Incident', saved.id, saved, getAuditContext(req));
    if (saved.severity === 'CRITICAL') {
        await notifyTelegram('INCIDENT_CRITICAL', { incident: saved });
    }
    else {
        await notifyTelegram('INCIDENT_CREATED', { incident: saved });
    }
    res.json(saved);
}));
router.put('/incidents/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('incident', 'update'), async (req, res) => {
    try {
        const incidents = await store.getIncidents();
        const existing = incidents.find((i) => i.id === requireParam(req.params.id, "ID"));
        if (!existing)
            return res.status(404).json({ error: 'Incident non trouvé' });
        const before = { ...existing };
        const incident = { ...existing, ...req.body, id: requireParam(req.params.id, "ID") };
        const after = await store.saveIncident(incident);
        // Audit trail
        await auditUpdate('Incident', requireParam(req.params.id, "ID"), before, after, getAuditContext(req));
        res.json(after);
    }
    catch (error) {
        console.error('Erreur modification incident:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// DEVIATIONS
// ============================================
router.get('/grids/:gridId/deviations', generalLimiter, ensureAuth, requirePermission('deviation', 'read'), async (req, res) => {
    try {
        const deviations = await store.getDeviations(requireParam(req.params.gridId, "ID de grille"));
        res.json(deviations);
    }
    catch (error) {
        console.error('Erreur liste écarts:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/deviations', generalLimiter, writeLimiter, ensureAuth, requirePermission('deviation', 'create'), validateCreateDeviation, handleValidationErrors, asyncHandler(async (req, res) => {
    const deviation = {
        id: nanoid(),
        createdBy: req.user.id,
        ...req.body,
    };
    const saved = await store.saveDeviation(deviation);
    // Audit trail
    await auditCreate('Deviation', saved.id, saved, getAuditContext(req));
    await notifyTelegram('DEVIATION_CREATED', { deviation: saved });
    res.json(saved);
}));
// ============================================
// AD LOGS
// ============================================
router.get('/grids/:gridId/ads', generalLimiter, ensureAuth, requirePermission('ads', 'read'), async (req, res) => {
    try {
        const ads = await store.getAdLogs(requireParam(req.params.gridId, "ID de grille"));
        res.json(ads);
    }
    catch (error) {
        console.error('Erreur liste publicités:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/ads', generalLimiter, writeLimiter, ensureAuth, requirePermission('ads', 'create'), validateCreateAdLog, handleValidationErrors, asyncHandler(async (req, res) => {
    const adLog = {
        id: nanoid(),
        status: 'SCHEDULED',
        adType: req.body.adType || 'SPOT',
        createdBy: req.user.id,
        ...req.body,
    };
    const saved = await store.saveAdLog(adLog);
    // Audit trail
    await auditCreate('AdLog', saved.id, saved, getAuditContext(req));
    await notifyTelegram('AD_PLANNED', { adLog: saved });
    res.json(saved);
}));
router.put('/ads/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('ads', 'update'), async (req, res) => {
    try {
        const adLogs = await store.getAdLogs();
        const existing = adLogs.find((a) => a.id === requireParam(req.params.id, "ID"));
        if (!existing)
            return res.status(404).json({ error: 'Pub non trouvée' });
        const before = { ...existing };
        const adLog = { ...existing, ...req.body, id: requireParam(req.params.id, "ID") };
        const after = await store.saveAdLog(adLog);
        // Audit trail
        await auditUpdate('AdLog', requireParam(req.params.id, "ID"), before, after, getAuditContext(req));
        // Vérifier si la pub a été manquée (logique métier à implémenter si nécessaire)
        // Le modèle AdLog n'a pas de champ 'status' dans le schéma Prisma
        // if ((after as any).status === 'MISSED') {
        //   await notifyTelegram('AD_MISSED', { adLog: after })
        // }
        res.json(after);
    }
    catch (error) {
        console.error('Erreur modification publicité:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// SHIFT LOGS
// ============================================
router.get('/grids/:gridId/shiftlogs', generalLimiter, ensureAuth, requirePermission('shiftlog', 'read'), async (req, res) => {
    try {
        const shiftLogs = await store.getShiftLogs(requireParam(req.params.gridId, "ID de grille"));
        res.json(shiftLogs);
    }
    catch (error) {
        console.error('Erreur liste journaux:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/shiftlogs', generalLimiter, writeLimiter, ensureAuth, requirePermission('shiftlog', 'create'), validateCreateShiftLog, handleValidationErrors, asyncHandler(async (req, res) => {
    const shiftLog = {
        id: nanoid(),
        createdBy: req.user.id,
        activities: [],
        incidents: [],
        pendingTasks: [],
        signatures: {},
        ...req.body,
    };
    const saved = await store.saveShiftLog(shiftLog);
    // Audit trail
    await auditCreate('ShiftLog', saved.id, saved, getAuditContext(req));
    res.json(saved);
}));
router.put('/shiftlogs/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('shiftlog', 'update'), async (req, res) => {
    try {
        const shiftLogs = await store.getShiftLogs();
        const existing = shiftLogs.find((s) => s.id === requireParam(req.params.id, "ID"));
        if (!existing)
            return res.status(404).json({ error: 'Journal non trouvé' });
        const before = { ...existing };
        const shiftLog = { ...existing, ...req.body, id: requireParam(req.params.id, "ID") };
        const after = await store.saveShiftLog(shiftLog);
        // Audit trail
        await auditUpdate('ShiftLog', requireParam(req.params.id, "ID"), before, after, getAuditContext(req));
        res.json(after);
    }
    catch (error) {
        console.error('Erreur modification journal:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// BROADCAST (Now/Next/Today)
// ============================================
router.get('/broadcast/now', generalLimiter, ensureAuth, requirePermission('program', 'read'), async (req, res) => {
    try {
        const now = new Date();
        const programs = await store.getPrograms();
        const current = programs.find((p) => {
            return p.opStatus === 'ON_AIR';
        });
        res.json(current || null);
    }
    catch (error) {
        console.error('Erreur broadcast now:', error);
        res.status(500).json({ error: error.message });
    }
});
router.get('/broadcast/next', generalLimiter, ensureAuth, requirePermission('program', 'read'), async (req, res) => {
    try {
        const programs = await store.getPrograms();
        const next = programs
            .filter((p) => ['CONFIRMED', 'READY', 'IN_PRODUCTION'].includes(p.opStatus))
            .sort((a, b) => a.startTime?.localeCompare(b.startTime) || 0)[0];
        res.json(next || null);
    }
    catch (error) {
        console.error('Erreur broadcast next:', error);
        res.status(500).json({ error: error.message });
    }
});
router.get('/broadcast/today', generalLimiter, ensureAuth, requirePermission('program', 'read'), async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const programs = await store.getPrograms();
        // Filtrer par jour - logique simplifiée
        res.json(programs.slice(0, 20)); // Limite pour l'exemple
    }
    catch (error) {
        console.error('Erreur broadcast today:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// NOTIFICATION RULES
// ============================================
router.get('/notifications/rules', generalLimiter, ensureAuth, requirePermission('notification', 'read'), async (req, res) => {
    try {
        const rules = await store.getNotificationRules();
        res.json(rules);
    }
    catch (error) {
        console.error('Erreur liste règles:', error);
        res.status(500).json({ error: error.message });
    }
});
router.post('/notifications/rules', generalLimiter, writeLimiter, ensureAuth, requirePermission('notification', 'create'), validateCreateNotificationRule, handleValidationErrors, asyncHandler(async (req, res) => {
    const rule = {
        id: nanoid(),
        eventType: req.body.eventType || req.body.event,
        enabled: req.body.enabled !== undefined ? req.body.enabled : true,
        throttleMin: req.body.throttleMin || (req.body.throttlingSec ? Math.floor(req.body.throttlingSec / 60) : null),
        ...req.body,
    };
    const saved = await store.saveNotificationRule(rule);
    // Audit trail
    await auditCreate('NotificationRule', saved.id, saved, getAuditContext(req));
    res.json(saved);
}));
router.put('/notifications/rules/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('notification', 'update'), async (req, res) => {
    try {
        const rules = await store.getNotificationRules();
        const existing = rules.find((r) => r.id === requireParam(req.params.id, "ID"));
        if (!existing)
            return res.status(404).json({ error: 'Règle non trouvée' });
        const before = { ...existing };
        const rule = { ...existing, ...req.body, id: requireParam(req.params.id, "ID") };
        const after = await store.saveNotificationRule(rule);
        // Audit trail
        await auditUpdate('NotificationRule', requireParam(req.params.id, "ID"), before, after, getAuditContext(req));
        res.json(after);
    }
    catch (error) {
        console.error('Erreur modification règle:', error);
        res.status(500).json({ error: error.message });
    }
});
router.delete('/notifications/rules/:id', generalLimiter, writeLimiter, ensureAuth, requirePermission('notification', 'delete'), async (req, res) => {
    try {
        const existing = await store.getNotificationRules();
        const rule = existing.find((r) => r.id === requireParam(req.params.id, "ID"));
        if (!rule)
            return res.status(404).json({ error: 'Règle non trouvée' });
        await store.deleteNotificationRule(requireParam(req.params.id, "ID"));
        // Audit trail
        await auditDelete('NotificationRule', requireParam(req.params.id, "ID"), rule, getAuditContext(req));
        res.json({ ok: true });
    }
    catch (error) {
        console.error('Erreur suppression règle:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// AUDIT LOGS
// ============================================
// Récupérer les logs d'audit pour une entité spécifique
router.get('/audit/:entityType/:entityId', generalLimiter, ensureAuth, requirePermission('audit', 'read'), async (req, res) => {
    try {
        const entityType = requireParam(req.params.entityType, "Type d'entité");
        const entityId = requireParam(req.params.entityId, "ID d'entité");
        const logs = await prisma.auditLog.findMany({
            where: {
                entityType,
                entityId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 50,
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        displayName: true,
                        role: true
                    }
                }
            }
        });
        res.json(logs);
    }
    catch (error) {
        console.error('Erreur logs audit:', error);
        res.status(500).json({ error: error.message });
    }
});
// Récupérer tous les logs d'audit avec filtres
router.get('/audit', generalLimiter, ensureAuth, requirePermission('audit', 'read'), async (req, res) => {
    try {
        const { entityType, entityId, userId, action, startDate, endDate, limit = 100 } = req.query;
        const where = {};
        if (entityType)
            where.entityType = entityType;
        if (entityId)
            where.entityId = entityId;
        if (userId)
            where.userId = userId;
        if (action)
            where.action = action;
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate)
                where.createdAt.gte = new Date(startDate);
            if (endDate)
                where.createdAt.lte = new Date(endDate);
        }
        const logs = await prisma.auditLog.findMany({
            where,
            orderBy: {
                createdAt: 'desc'
            },
            take: Number(limit),
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        displayName: true,
                        role: true
                    }
                }
            }
        });
        res.json(logs);
    }
    catch (error) {
        console.error('Erreur logs audit:', error);
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// ENDPOINTS ALERTES BROADCAST
// ============================================
/**
 * POST /api/v3/alerts/daily-schedule
 * Envoie le programme journalier (matin ou soir)
 * Requiert: ADMIN ou DIRECTION
 */
router.post('/alerts/daily-schedule', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'alert', action: 'send' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const { gridId, period } = req.body;
    if (!gridId) {
        return res.status(400).json({ error: 'gridId requis' });
    }
    if (period !== 'MORNING' && period !== 'EVENING') {
        return res.status(400).json({ error: 'period doit être MORNING ou EVENING' });
    }
    const { sendDailySchedule } = await import('./alerts/index.js');
    const success = await sendDailySchedule(gridId, period);
    if (success) {
        res.json({
            ok: true,
            message: `Programme ${period.toLowerCase()} envoyé avec succès`,
            period,
            gridId
        });
    }
    else {
        res.status(500).json({ error: 'Erreur lors de l\'envoi du programme' });
    }
}));
/**
 * POST /api/v3/alerts/preparation/:programId
 * Envoie une alerte de préparation pour un programme
 * Requiert: ADMIN ou DIRECTION
 */
router.post('/alerts/preparation/:programId', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'alert', action: 'send' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const programId = requireParam(req.params.programId, "ID de programme");
    const { sendPreparationAlert } = await import('./alerts/index.js');
    const success = await sendPreparationAlert(programId);
    if (success) {
        res.json({
            ok: true,
            message: 'Alerte de préparation envoyée avec succès',
            programId
        });
    }
    else {
        res.status(500).json({ error: 'Erreur lors de l\'envoi de l\'alerte' });
    }
}));
/**
 * POST /api/v3/alerts/on-air/:programId
 * Envoie une alerte ON AIR pour un programme
 * Requiert: ADMIN ou DIRECTION
 */
router.post('/alerts/on-air/:programId', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'alert', action: 'send' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const programId = requireParam(req.params.programId, "ID de programme");
    const { sendOnAirAlert } = await import('./alerts/index.js');
    const success = await sendOnAirAlert(programId);
    if (success) {
        res.json({
            ok: true,
            message: 'Alerte ON AIR envoyée avec succès',
            programId
        });
    }
    else {
        res.status(500).json({ error: 'Erreur lors de l\'envoi de l\'alerte ON AIR' });
    }
}));
/**
 * POST /api/v3/alerts/anomaly/:programId
 * Envoie une alerte d'anomalie pour un programme
 * Requiert: ADMIN ou DIRECTION
 */
router.post('/alerts/anomaly/:programId', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'alert', action: 'send' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const programId = requireParam(req.params.programId, "ID de programme");
    const { type, expectedTime, actualTime } = req.body;
    if (!type || !['NOT_STARTED', 'DELAYED', 'OVERRUN', 'SKIPPED', 'MANUAL_OVERRIDE'].includes(type)) {
        return res.status(400).json({ error: 'type invalide (NOT_STARTED, DELAYED, OVERRUN, SKIPPED, MANUAL_OVERRIDE)' });
    }
    const { sendAnomalyAlert } = await import('./alerts/index.js');
    const success = await sendAnomalyAlert(programId, type, expectedTime, actualTime);
    if (success) {
        res.json({
            ok: true,
            message: 'Alerte d\'anomalie envoyée avec succès',
            programId,
            type
        });
    }
    else {
        res.status(500).json({ error: 'Erreur lors de l\'envoi de l\'alerte d\'anomalie' });
    }
}));
/**
 * POST /api/v3/alerts/end-of-service
 * Envoie le rapport de fin de service
 * Requiert: ADMIN ou DIRECTION
 */
router.post('/alerts/end-of-service', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'alert', action: 'send' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const { gridId, date } = req.body;
    if (!gridId) {
        return res.status(400).json({ error: 'gridId requis' });
    }
    const reportDate = date ? new Date(date) : new Date();
    const { sendEndOfServiceReport } = await import('./alerts/index.js');
    const success = await sendEndOfServiceReport(gridId, reportDate);
    if (success) {
        res.json({
            ok: true,
            message: 'Rapport de fin de service envoyé avec succès',
            gridId,
            date: reportDate.toISOString()
        });
    }
    else {
        res.status(500).json({ error: 'Erreur lors de l\'envoi du rapport' });
    }
}));
/**
 * GET /api/v3/alerts/config
 * Récupère la configuration des alertes (sans secrets)
 * Requiert: ADMIN
 */
router.get('/alerts/config', generalLimiter, ensureAuth, requirePermission('admin', 'read'), asyncHandler(async (req, res) => {
    const { loadAlertConfig } = await import('./alerts/config.js');
    const config = loadAlertConfig();
    // Ne pas exposer les secrets
    res.json({
        telegram: {
            enabled: config.telegram.enabled,
            chatIdConfigured: !!config.telegram.chatId,
            botTokenConfigured: !!config.telegram.botToken,
        },
        email: {
            enabled: config.email.enabled,
            smtpHost: config.email.smtpHost,
            smtpPort: config.email.smtpPort,
            fromEmail: config.email.fromEmail,
            toEmailsCount: config.email.toEmails.length,
        },
        schedules: config.schedules,
        preparationAlerts: config.preparationAlerts,
    });
}));
// ============================================
// ENDPOINTS TEMPLATES RAMADAN
// ============================================
/**
 * GET /api/v3/ramadan/templates
 * Liste tous les templates Ramadan disponibles
 */
router.get('/ramadan/templates', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'grid', action: 'create' },
    { resource: 'grid', action: 'update' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const { getAllTemplates } = await import('./ramadan/templates.js');
    const templates = getAllTemplates();
    // Formater pour l'API (sans les programmes complets)
    const templatesList = templates.map(t => ({
        id: t.id,
        name: t.name,
        type: t.type,
        description: t.description,
        programsCount: t.programs.length,
        metadata: t.metadata,
    }));
    res.json(templatesList);
}));
/**
 * GET /api/v3/ramadan/templates/:type
 * Récupère un template spécifique avec ses programmes
 */
router.get('/ramadan/templates/:type', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'grid', action: 'create' },
    { resource: 'grid', action: 'update' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const { RamadanTemplateType } = await import('./ramadan/types.js');
    const { getTemplate } = await import('./ramadan/templates.js');
    const type = req.params.type;
    if (!Object.values(RamadanTemplateType).includes(type)) {
        return res.status(400).json({ error: 'Type de template invalide' });
    }
    const template = getTemplate(type);
    res.json(template);
}));
/**
 * POST /api/v3/ramadan/apply
 * Applique un template Ramadan à une grille
 */
router.post('/ramadan/apply', generalLimiter, ensureAuth, requireAnyPermission([
    { resource: 'grid', action: 'update' },
    { resource: 'admin', action: 'all' }
]), asyncHandler(async (req, res) => {
    const { RamadanTemplateType } = await import('./ramadan/types.js');
    const { applyRamadanTemplate, applyRamadanTemplatesByWeek } = await import('./ramadan/apply.js');
    const { gridId, templateType, startDate, endDate, overwriteExisting, applyToWeek } = req.body;
    if (!gridId) {
        return res.status(400).json({ error: 'gridId requis' });
    }
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ error: 'Utilisateur non authentifié' });
    }
    if (applyToWeek) {
        // Appliquer les templates pour toute la semaine
        const results = await applyRamadanTemplatesByWeek(gridId, new Date(startDate || Date.now()), new Date(endDate || Date.now()), userId, overwriteExisting || false);
        res.json({
            success: results.every(r => r.success),
            results,
            summary: {
                totalProgramsCreated: results.reduce((sum, r) => sum + r.programsCreated, 0),
                totalProgramsSkipped: results.reduce((sum, r) => sum + r.programsSkipped, 0),
                totalErrors: results.reduce((sum, r) => sum + r.errors.length, 0),
            },
        });
    }
    else {
        // Appliquer un template spécifique
        if (!templateType || !Object.values(RamadanTemplateType).includes(templateType)) {
            return res.status(400).json({ error: 'templateType invalide' });
        }
        const result = await applyRamadanTemplate({
            gridId,
            templateType,
            startDate: new Date(startDate || Date.now()),
            endDate: new Date(endDate || Date.now()),
            userId,
            overwriteExisting: overwriteExisting || false,
        });
        res.json(result);
    }
}));
/**
 * GET /api/v3/grids/:gridId/epg
 * Génère l'EPG (Electronic Program Guide) au format JSON pour vMix
 */
router.get('/grids/:gridId/epg', generalLimiter, ensureAuth, asyncHandler(async (req, res) => {
    const { generateEPG, generateEPGForPeriod } = await import('./lib/epg-generator.js');
    const gridId = req.params.gridId;
    if (!gridId) {
        return res.status(400).json({ error: 'gridId requis' });
    }
    // Paramètres optionnels
    const { date, startDate, endDate } = req.query;
    try {
        let epg;
        if (startDate && endDate) {
            // Générer pour une période
            epg = await generateEPGForPeriod(gridId, new Date(startDate), new Date(endDate));
        }
        else if (date) {
            // Générer pour une date spécifique
            epg = await generateEPG(gridId, new Date(date));
        }
        else {
            // Générer pour aujourd'hui
            epg = await generateEPG(gridId);
        }
        res.json(epg);
    }
    catch (error) {
        console.error('Erreur génération EPG:', error);
        res.status(500).json({ error: error.message || 'Erreur génération EPG' });
    }
}));
/**
 * GET /api/v3/grids/:gridId/epg/download
 * Télécharge l'EPG au format JSON
 */
router.get('/grids/:gridId/epg/download', generalLimiter, ensureAuth, asyncHandler(async (req, res) => {
    const { generateEPG, generateEPGForPeriod } = await import('./lib/epg-generator.js');
    const gridId = req.params.gridId;
    if (!gridId) {
        return res.status(400).json({ error: 'gridId requis' });
    }
    // Paramètres optionnels
    const { date, startDate, endDate } = req.query;
    try {
        let epg;
        if (startDate && endDate) {
            // Générer pour une période
            epg = await generateEPGForPeriod(gridId, new Date(startDate), new Date(endDate));
        }
        else if (date) {
            // Générer pour une date spécifique
            epg = await generateEPG(gridId, new Date(date));
        }
        else {
            // Générer pour aujourd'hui
            epg = await generateEPG(gridId);
        }
        // Récupérer le nom de la grille pour le nom de fichier
        const grid = await prisma.grid.findUnique({
            where: { id: gridId },
            select: { name: true },
        });
        const filename = `epg-${grid?.name || gridId}-${new Date().toISOString().split('T')[0]}.json`
            .replace(/[^a-z0-9.-]/gi, '-')
            .toLowerCase();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.json(epg);
    }
    catch (error) {
        console.error('Erreur génération EPG:', error);
        res.status(500).json({ error: error.message || 'Erreur génération EPG' });
    }
}));
export default router;
//# sourceMappingURL=api-v3-prisma.js.map