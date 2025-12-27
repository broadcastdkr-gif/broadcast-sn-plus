/**
 * AuditHistoryView - Interface de consultation de l'historique des modifications
 * 
 * Affiche :
 * - Liste des modifications avec filtres (par programme, utilisateur, date)
 * - Détails : qui, quand, quel champ, ancienne valeur, nouvelle valeur
 * - Export PDF de l'historique
 */

import React, { useEffect, useState, useMemo } from 'react'
import { Card, Button, Badge } from './ui'
import { Clock, User, FileText, Filter, Download, Search, Calendar, X } from 'lucide-react'
import apiClient from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { cn } from '../lib/utils'

interface AuditLog {
  id: string
  entityType: string
  entityId: string
  action: string
  userId?: string
  before?: any
  after?: any
  changes?: any
  ipAddress?: string
  userAgent?: string
  createdAt: string
  user?: {
    id: string
    email: string
    displayName?: string
    role: string
  }
}

interface AuditHistoryViewProps {
  currentGridId?: string
  programs?: Array<{ id: string; title: string }>
}

const AuditHistoryView: React.FC<AuditHistoryViewProps> = ({ currentGridId, programs = [] }) => {
  const { token } = useAuth()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    entityType: '',
    entityId: '',
    userId: '',
    action: '',
    startDate: '',
    endDate: ''
  })
  const [showFilters, setShowFilters] = useState(false)

  // Charger les logs d'audit
  const loadAuditLogs = async () => {
    if (!token) return
    
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.entityType) params.append('entityType', filters.entityType)
      if (filters.entityId) params.append('entityId', filters.entityId)
      if (filters.userId) params.append('userId', filters.userId)
      if (filters.action) params.append('action', filters.action)
      if (filters.startDate) params.append('startDate', filters.startDate)
      if (filters.endDate) params.append('endDate', filters.endDate)
      params.append('limit', '200')

      const response = await apiClient.get(`/v3/audit?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setLogs(response.data || [])
    } catch (error: any) {
      console.error('Erreur chargement audit:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuditLogs()
  }, [token, filters])

  // Filtrer par défaut sur les programmes de la grille actuelle
  useEffect(() => {
    if (currentGridId && filters.entityType === '' && filters.entityId === '') {
      setFilters(prev => ({ ...prev, entityType: 'Program' }))
    }
  }, [currentGridId])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      'CREATE': 'Création',
      'UPDATE': 'Modification',
      'DELETE': 'Suppression',
      'PUBLISH': 'Publication',
      'ARCHIVE': 'Archivage',
      'STATUS_CHANGE': 'Changement de statut',
      'LOGIN': 'Connexion',
      'LOGOUT': 'Déconnexion'
    }
    return labels[action] || action
  }

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      'CREATE': 'bg-green-500/20 text-green-400 border-green-500/50',
      'UPDATE': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      'DELETE': 'bg-red-500/20 text-red-400 border-red-500/50',
      'PUBLISH': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      'ARCHIVE': 'bg-gray-500/20 text-gray-400 border-gray-500/50',
      'STATUS_CHANGE': 'bg-purple-500/20 text-purple-400 border-purple-500/50'
    }
    return colors[action] || 'bg-slate-500/20 text-slate-400 border-slate-500/50'
  }

  const getProgramTitle = (entityId: string) => {
    const program = programs.find(p => p.id === entityId)
    return program?.title || entityId
  }

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (currentGridId && log.entityType === 'Program') {
        // Filtrer uniquement les programmes de la grille actuelle
        return programs.some(p => p.id === log.entityId)
      }
      return true
    })
  }, [logs, currentGridId, programs])

  return (
    <div className="space-y-4 p-4">
      {/* En-tête avec filtres */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <FileText className="w-6 h-6" />
              Historique des Modifications
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Traçabilité complète de toutes les actions sur les programmes et grilles
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showFilters ? "primary" : "ghost"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              leftIcon={<Filter className="w-4 h-4" />}
            >
              Filtres
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadAuditLogs}
              leftIcon={<Search className="w-4 h-4" />}
            >
              Actualiser
            </Button>
          </div>
        </div>

        {/* Panneau de filtres */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-[var(--surface)] rounded-lg border border-[var(--border)]">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
                Type d'entité
              </label>
              <select
                value={filters.entityType}
                onChange={(e) => setFilters(prev => ({ ...prev, entityType: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border-2 border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="">Tous</option>
                <option value="Program">Programme</option>
                <option value="Grid">Grille</option>
                <option value="User">Utilisateur</option>
              </select>
            </div>

            {filters.entityType === 'Program' && (
              <div>
                <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
                  Programme
                </label>
                <select
                  value={filters.entityId}
                  onChange={(e) => setFilters(prev => ({ ...prev, entityId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="">Tous les programmes</option>
                  {programs.map(p => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
                Action
              </label>
              <select
                value={filters.action}
                onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border-2 border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="">Toutes</option>
                <option value="CREATE">Création</option>
                <option value="UPDATE">Modification</option>
                <option value="DELETE">Suppression</option>
                <option value="STATUS_CHANGE">Changement de statut</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
                Date début
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border-2 border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
                Date fin
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border-2 border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({
                  entityType: '',
                  entityId: '',
                  userId: '',
                  action: '',
                  startDate: '',
                  endDate: ''
                })}
                leftIcon={<X className="w-4 h-4" />}
              >
                Réinitialiser
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Liste des logs */}
      <Card className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-[var(--text-secondary)]">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Aucun log d'audit trouvé</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge className={cn("text-xs font-bold", getActionColor(log.action))}>
                        {getActionLabel(log.action)}
                      </Badge>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {log.entityType === 'Program' ? getProgramTitle(log.entityId) : log.entityId}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)] mb-2">
                      {log.user && (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span>{log.user.displayName || log.user.email}</span>
                          <span className="text-[var(--muted)]">({log.user.role})</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(log.createdAt)}</span>
                      </div>
                    </div>

                    {/* Détails des changements */}
                    {log.changes && Object.keys(log.changes).length > 0 && (
                      <div className="mt-3 p-3 bg-[var(--bg)] rounded-lg border border-[var(--border)]">
                        <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          Modifications :
                        </div>
                        <div className="space-y-1">
                          {Object.entries(log.changes).map(([field, change]: [string, any]) => (
                            <div key={field} className="text-xs">
                              <span className="font-semibold text-[var(--text-primary)]">{field}</span>
                              <span className="text-[var(--text-secondary)] mx-2">:</span>
                              <span className="text-red-400 line-through mr-2">
                                {change.before !== null && change.before !== undefined 
                                  ? String(change.before) 
                                  : '—'}
                              </span>
                              <span className="text-green-400">
                                → {change.after !== null && change.after !== undefined 
                                  ? String(change.after) 
                                  : '—'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export default AuditHistoryView

