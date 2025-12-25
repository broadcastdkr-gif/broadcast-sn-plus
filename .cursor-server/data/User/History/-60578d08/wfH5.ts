/**
 * Authentification V3 avec Prisma et RBAC
 * 
 * Remplace auth-v3.js avec support Prisma et permissions granulaires
 */

import { type Request, type Response, type NextFunction } from 'express'
import prisma from './lib/prisma.js'
import { signToken, verifyToken } from './lib/jwt.js'
import { hasPermission } from './lib/rbac.js'
import { auditLogin, auditLogout, getAuditContext } from './lib/audit.js'
import { UnauthorizedError } from './lib/errors.js'

// Extension de Request pour inclure user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string
        email: string
        role: string
        uid?: string
      }
    }
  }
}

/**
 * Middleware d'authentification V3 avec Prisma
 */
export async function ensureAuth(req: Request, res: Response, next: NextFunction) {
  const hdr = req.headers.authorization || ''
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null
  
  if (!token) {
    return res.status(401).json({ error: 'Missing token' })
  }
  
  try {
    const decoded = verifyToken(token) as any
    
    // Récupérer l'utilisateur depuis Prisma
    try {
      const user = await prisma.user.findUnique({
        where: { email: decoded.email }
      })

      if (user && user.isActive) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role,
          uid: decoded.uid || user.id
        }

        // Mettre à jour lastLoginAt
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() }
        })

        // Audit login (seulement si nouveau login)
        if (!user.lastLoginAt || 
            (user.lastLoginAt && Date.now() - user.lastLoginAt.getTime() > 3600000)) {
          await auditLogin(user.id, getAuditContext(req))
        }
      } else if (!user) {
        // Créer l'utilisateur avec rôle par défaut si n'existe pas
        const newUser = await prisma.user.create({
          data: {
            email: decoded.email,
            displayName: decoded.name || decoded.displayName || decoded.email,
            role: 'PROGRAMMER', // Rôle par défaut
            isActive: true
          }
        })

        req.user = {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          uid: decoded.uid || newUser.id
        }

        await auditLogin(newUser.id, getAuditContext(req))
      } else {
        return res.status(403).json({ error: 'Compte désactivé' })
      }
    } catch (error) {
      console.error('Erreur DB auth:', error)
      // Fallback si erreur DB
      req.user = {
        id: decoded.uid || decoded.email,
        email: decoded.email,
        role: decoded.role || 'PROGRAMMER',
        uid: decoded.uid
      }
    }
    
    next()
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

/**
 * Vérifie que l'utilisateur a un des rôles requis (compatibilité)
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ 
        error: 'Accès refusé',
        required: roles,
        current: user?.role 
      })
    }
    next()
  }
}

/**
 * Vérifie une permission spécifique (nouveau système RBAC)
 */
export function requirePermission(resource: string, action: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Non authentifié' })
    }

    const hasPerm = await hasPermission(userId, resource, action)

    if (!hasPerm) {
      return res.status(403).json({ 
        error: 'Permission refusée',
        required: `${resource}:${action}`
      })
    }

    next()
  }
}

/**
 * Vérifie plusieurs permissions (OR)
 */
export function requireAnyPermission(permissions: Array<{ resource: string; action: string }>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Non authentifié' })
    }

    for (const perm of permissions) {
      if (await hasPermission(userId, perm.resource, perm.action)) {
        return next()
      }
    }

    return res.status(403).json({ 
      error: 'Permission refusée',
      required: permissions.map(p => `${p.resource}:${p.action}`)
    })
  }
}

