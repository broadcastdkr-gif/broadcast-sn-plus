/**
 * Store V3 avec Prisma - Remplacement de store-v3.js
 *
 * Utilise PostgreSQL comme source de vérité via Prisma
 * Compatible avec l'API existante
 */
import prisma from './lib/prisma';
import { Prisma } from '@prisma/client';
// ============================================
// GRIDS
// ============================================
export async function getGrids() {
    return prisma.grid.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function getGrid(id) {
    return prisma.grid.findUnique({
        where: { id },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function setGrids(list) {
    // Non utilisé avec Prisma - utiliser saveGrid individuellement
    throw new Error('setGrids non supporté avec Prisma - utiliser saveGrid');
}
export async function saveGrid(grid) {
    // Mapper le type de grille : Prisma accepte uniquement WEEKLY, DAILY, CUSTOM
    // La validation backend accepte aussi SPECIAL et RAMADAN
    const mapGridType = (type) => {
        if (!type)
            return 'WEEKLY';
        const upper = type.toUpperCase();
        if (upper === 'WEEKLY' || upper === 'DAILY' || upper === 'CUSTOM') {
            return upper;
        }
        // SPECIAL et RAMADAN → CUSTOM
        if (upper === 'SPECIAL' || upper === 'RAMADAN')
            return 'CUSTOM';
        return 'WEEKLY'; // Par défaut
    };
    const data = {
        id: grid.id,
        name: grid.name,
        type: mapGridType(grid.type),
        startDate: new Date(grid.startDate),
        endDate: new Date(grid.endDate),
        status: (grid.status?.toUpperCase() || 'DRAFT'),
        publishedAt: grid.publishedAt ? new Date(grid.publishedAt) : null,
        archivedAt: grid.archivedAt ? new Date(grid.archivedAt) : null,
        creator: {
            connect: { id: grid.createdBy }
        }
    };
    return prisma.grid.upsert({
        where: { id: grid.id },
        update: {
            name: data.name,
            type: data.type,
            startDate: data.startDate,
            endDate: data.endDate,
            status: data.status,
            publishedAt: data.publishedAt,
            archivedAt: data.archivedAt
        },
        create: data
    });
}
export async function deleteGrid(id) {
    return prisma.grid.delete({
        where: { id }
    });
}
// ============================================
// PROGRAMS
// ============================================
export async function getPrograms(gridId = null) {
    return prisma.program.findMany({
        where: gridId ? { gridId } : undefined,
        orderBy: [
            { startTime: 'asc' },
            { createdAt: 'asc' }
        ],
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function getProgram(id) {
    return prisma.program.findUnique({
        where: { id },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function setPrograms(list) {
    throw new Error('setPrograms non supporté avec Prisma - utiliser saveProgram');
}
export async function saveProgram(program) {
    // Convertir les jours si nécessaire
    let days = [];
    if (Array.isArray(program.days)) {
        const dayMap = {
            'Dimanche': 0, 'Sunday': 0,
            'Lundi': 1, 'Monday': 1,
            'Mardi': 2, 'Tuesday': 2,
            'Mercredi': 3, 'Wednesday': 3,
            'Jeudi': 4, 'Thursday': 4,
            'Vendredi': 5, 'Friday': 5,
            'Samedi': 6, 'Saturday': 6
        };
        days = program.days.map((d) => {
            if (typeof d === 'number')
                return d;
            if (typeof d === 'string')
                return dayMap[d] ?? parseInt(d);
            return 0;
        }).filter((d) => d >= 0 && d <= 6);
    }
    // Mapper opStatus de la validation backend vers les valeurs Prisma
    // Prisma accepte : DRAFT, READY, AIRED, CANCELLED
    // Validation accepte : PLANNED, CONFIRMED, IN_PRODUCTION, READY, ON_AIR, DONE, CANCELED
    const mapOpStatus = (status) => {
        if (!status)
            return 'DRAFT';
        const upper = status.toUpperCase();
        // Mapping vers les valeurs Prisma
        if (upper === 'READY' || upper === 'CONFIRMED' || upper === 'IN_PRODUCTION')
            return 'READY';
        if (upper === 'AIRED' || upper === 'ON_AIR' || upper === 'DONE')
            return 'AIRED';
        if (upper === 'CANCELLED' || upper === 'CANCELED')
            return 'CANCELLED';
        // Par défaut : DRAFT (pour PLANNED, etc.)
        return 'DRAFT';
    };
    // Mapper le type de programme
    const mapProgramType = (type) => {
        if (!type)
            return 'PAD';
        const upper = type.toUpperCase();
        if (['LIVE', 'REPLAY', 'PAD', 'ADS', 'SPECIAL'].includes(upper)) {
            return upper;
        }
        // Mapping des anciens types
        if (upper === 'LIVE' || upper.includes('LIVE'))
            return 'LIVE';
        if (upper === 'REPLAY' || upper.includes('REPLAY'))
            return 'REPLAY';
        if (upper === 'ADS' || upper.includes('ADS') || upper.includes('PUBLICITE'))
            return 'ADS';
        if (upper === 'SPECIAL' || upper.includes('SPECIAL'))
            return 'SPECIAL';
        return 'PAD'; // Par défaut
    };
    // Préparer les données pour Prisma (uniquement les champs du schéma)
    const updateData = {
        title: program.title,
        startTime: program.startTime || program.start,
        endTime: program.endTime || program.end,
        durationMin: program.durationMin || program.duration || 60,
        days,
        category: program.category || null,
        type: mapProgramType(program.type || program.typeDiffusion),
        description: program.description || null,
        opStatus: mapOpStatus(program.opStatus),
    };
    // Supprimer les champs undefined/null pour éviter les erreurs Prisma
    Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
            delete updateData[key];
        }
    });
    const existing = await prisma.program.findUnique({ where: { id: program.id } });
    if (existing) {
        return prisma.program.update({
            where: { id: program.id },
            data: updateData
        });
    }
    else {
        return prisma.program.create({
            data: {
                id: program.id,
                ...updateData,
                grid: {
                    connect: { id: program.gridId }
                },
                creator: {
                    connect: { id: program.createdBy }
                }
            }
        });
    }
}
export async function deleteProgram(id) {
    return prisma.program.delete({
        where: { id }
    });
}
// ============================================
// INCIDENTS
// ============================================
export async function getIncidents(gridId = null) {
    return prisma.incident.findMany({
        where: gridId ? { gridId } : undefined,
        orderBy: { occurredAt: 'desc' },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function saveIncident(incident) {
    const updateData = {
        title: incident.title,
        description: incident.description,
        severity: (incident.severity?.toUpperCase() || 'MINOR'),
        status: (incident.status?.toUpperCase() || 'OPEN'),
        occurredAt: new Date(incident.occurredAt || incident.time || new Date()),
    };
    if (incident.resolvedAt !== undefined) {
        updateData.resolvedAt = incident.resolvedAt ? new Date(incident.resolvedAt) : null;
    }
    if (incident.programId !== undefined) {
        updateData.programId = incident.programId || null;
    }
    const existing = await prisma.incident.findUnique({ where: { id: incident.id } });
    if (existing) {
        return prisma.incident.update({
            where: { id: incident.id },
            data: updateData
        });
    }
    else {
        return prisma.incident.create({
            data: {
                id: incident.id,
                ...updateData,
                grid: {
                    connect: { id: incident.gridId }
                },
                creator: {
                    connect: { id: incident.createdBy }
                }
            }
        });
    }
}
export async function deleteIncident(id) {
    return prisma.incident.delete({
        where: { id }
    });
}
// ============================================
// DEVIATIONS
// ============================================
export async function getDeviations(gridId = null) {
    return prisma.deviation.findMany({
        where: gridId ? { gridId } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function saveDeviation(deviation) {
    const updateData = {
        plannedTime: deviation.plannedTime || deviation.planned?.start || '00:00',
        actualTime: deviation.actualTime || deviation.aired?.start || '00:00',
        plannedDuration: deviation.plannedDuration ||
            (deviation.planned?.duration ? parseInt(deviation.planned.duration) : 60),
        actualDuration: deviation.actualDuration ||
            (deviation.aired?.duration ? parseInt(deviation.aired.duration) : 60),
        reason: deviation.reason || deviation.justification,
    };
    if (deviation.programId !== undefined) {
        updateData.programId = deviation.programId || null;
    }
    const existing = await prisma.deviation.findUnique({ where: { id: deviation.id } });
    if (existing) {
        return prisma.deviation.update({
            where: { id: deviation.id },
            data: updateData
        });
    }
    else {
        return prisma.deviation.create({
            data: {
                id: deviation.id,
                ...updateData,
                grid: {
                    connect: { id: deviation.gridId }
                },
                creator: {
                    connect: { id: deviation.createdBy }
                }
            }
        });
    }
}
// ============================================
// AD LOGS
// ============================================
export async function getAdLogs(gridId = null) {
    return prisma.adLog.findMany({
        where: gridId ? { gridId } : undefined,
        orderBy: { createdAt: 'asc' }
    });
}
export async function saveAdLog(adLog) {
    const updateData = {
        title: adLog.title || adLog.spotTitle,
        durationMin: adLog.durationMin || (adLog.durationSec ? Math.ceil(adLog.durationSec / 60) : null),
    };
    if (adLog.programId !== undefined) {
        updateData.programId = adLog.programId || null;
    }
    const existing = await prisma.adLog.findUnique({ where: { id: adLog.id } });
    if (existing) {
        return prisma.adLog.update({
            where: { id: adLog.id },
            data: updateData
        });
    }
    else {
        return prisma.adLog.create({
            data: {
                id: adLog.id || undefined,
                ...updateData,
                gridId: adLog.gridId
            }
        });
    }
}
// ============================================
// SHIFT LOGS
// ============================================
export async function getShiftLogs(gridId = null) {
    return prisma.shiftLog.findMany({
        where: gridId ? { gridId } : undefined,
        orderBy: { shiftDate: 'desc' },
        include: {
            creator: {
                select: {
                    id: true,
                    email: true,
                    displayName: true
                }
            }
        }
    });
}
export async function saveShiftLog(shiftLog) {
    const updateData = {
        shiftDate: new Date(shiftLog.shiftDate || shiftLog.shiftStart || new Date()),
        shiftType: (shiftLog.shiftType?.toUpperCase() || 'DAY'),
        operatorName: shiftLog.operatorName || shiftLog.outgoingTeam,
        activities: shiftLog.activities ? (typeof shiftLog.activities === 'string' ? shiftLog.activities : JSON.stringify(shiftLog.activities)) : null,
        notes: shiftLog.notes || shiftLog.handoverNotes,
        issues: shiftLog.issues || shiftLog.specialInstructions,
        handoverTo: shiftLog.handoverTo || shiftLog.incomingTeam,
    };
    const existing = await prisma.shiftLog.findUnique({ where: { id: shiftLog.id } });
    if (existing) {
        return prisma.shiftLog.update({
            where: { id: shiftLog.id },
            data: updateData
        });
    }
    else {
        return prisma.shiftLog.create({
            data: {
                id: shiftLog.id,
                ...updateData,
                grid: {
                    connect: { id: shiftLog.gridId }
                },
                creator: {
                    connect: { id: shiftLog.createdBy }
                }
            }
        });
    }
}
// ============================================
// NOTIFICATION RULES
// ============================================
export async function getNotificationRules() {
    return prisma.notificationRule.findMany({
        orderBy: { createdAt: 'desc' }
    });
}
export async function saveNotificationRule(rule) {
    const updateData = {
        eventType: rule.eventType || rule.event,
        chatId: rule.chatId,
        enabled: rule.enabled !== undefined ? rule.enabled : true,
        throttleMin: rule.throttleMin || (rule.throttlingSec ? Math.floor(rule.throttlingSec / 60) : null),
    };
    if (rule.lastSentAt !== undefined) {
        updateData.lastSentAt = rule.lastSentAt ? new Date(rule.lastSentAt) : null;
    }
    const existing = await prisma.notificationRule.findUnique({ where: { id: rule.id } });
    if (existing) {
        return prisma.notificationRule.update({
            where: { id: rule.id },
            data: updateData
        });
    }
    else {
        return prisma.notificationRule.create({
            data: {
                id: rule.id,
                ...updateData
            }
        });
    }
}
export async function deleteNotificationRule(id) {
    return prisma.notificationRule.delete({
        where: { id }
    });
}
// ============================================
// USERS
// ============================================
export async function getUsers() {
    return prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            email: true,
            displayName: true,
            role: true,
            passwordHash: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
        }
    });
}
export async function getUserByEmail(email) {
    return prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            displayName: true,
            role: true,
            passwordHash: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
        }
    });
}
export async function saveUser(user) {
    const data = {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: (user.role?.toUpperCase() || 'VIEWER'),
        passwordHash: user.passwordHash,
        isActive: user.isActive !== undefined ? user.isActive : true
    };
    return prisma.user.upsert({
        where: { email: user.email },
        update: {
            displayName: data.displayName,
            role: data.role,
            passwordHash: data.passwordHash,
            isActive: data.isActive,
        },
        create: data
    });
}
//# sourceMappingURL=store-v3-prisma.js.map