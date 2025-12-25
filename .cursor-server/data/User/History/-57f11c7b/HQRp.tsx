import React, { useEffect, useState } from 'react'
import { Card, Button, Badge, Modal } from './ui'
import { Calendar, Copy, Archive, Eye, Plus, FileText } from 'lucide-react'
import { cn } from '../lib/utils'
import axios from 'axios'

interface Grid {
  id: string
  name: string
  type: 'weekly' | 'special' | 'ramadan'
  startDate: string
  endDate: string
  status: 'draft' | 'published' | 'archived'
  version: number
  createdAt: string
}

interface GridSelectorProps {
  onSelectGrid: (gridId: string) => void
  onCreateGrid?: () => void
}

const GridSelector: React.FC<GridSelectorProps> = ({ onSelectGrid, onCreateGrid }) => {
  const [grids, setGrids] = useState<Grid[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all')

  useEffect(() => {
    loadGrids()
  }, [])

  const loadGrids = async () => {
    // Vérifier qu'un token existe avant de charger les grilles
    const token = localStorage.getItem('token')
    if (!token) {
      console.log('⚠️ Aucun token disponible, arrêt du chargement des grilles')
      setLoading(false)
      return
    }

    try {
      const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
      const response = await axios.get(`${apiBase}/v3/grids`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 30000, // 30 secondes
      })
      setGrids(response.data)
    } catch (error: any) {
      // Ignorer les erreurs d'annulation de requête (ECONNABORTED)
      if (error.code === 'ECONNABORTED' || error.message === 'Request aborted' || error.name === 'CanceledError') {
        console.log('Requête annulée (normal si navigation rapide)')
        return
      }
      // Gestion spéciale pour les erreurs 401 (non authentifié)
      if (error.response?.status === 401) {
        console.log('⚠️ Token invalide ou expiré, arrêt du chargement des grilles')
        // Nettoyer le token invalide
        localStorage.removeItem('token')
        localStorage.removeItem('localUser')
        setLoading(false)
        return
      }
      // Gestion spéciale pour les erreurs 429
      if (error.response?.status === 429) {
        const retryAfter = error.response.headers['retry-after'] || 5
        console.log(`⏳ Rate limit atteint, réessai dans ${retryAfter} secondes...`)
        // Retry après le délai
        setTimeout(() => {
          loadGrids()
        }, parseInt(retryAfter) * 1000)
        return
      }
      console.error('Erreur chargement grilles:', error)
      console.error('Détails:', error.response?.data || error.message || error)
    } finally {
      setLoading(false)
    }
  }

  const handlePublish = async (gridId: string) => {
    try {
      const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
      await axios.post(`${apiBase}/v3/grids/${gridId}/publish`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      loadGrids()
    } catch (error) {
      console.error('Erreur publication:', error)
    }
  }

  const handleArchive = async (gridId: string) => {
    try {
      const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
      await axios.post(`${apiBase}/v3/grids/${gridId}/archive`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      loadGrids()
    } catch (error) {
      console.error('Erreur archivage:', error)
    }
  }

  const handleDuplicate = async (grid: Grid) => {
    try {
      const newGrid = {
        ...grid,
        name: `${grid.name} (copie)`,
        status: 'draft',
        version: 1,
      }
      delete newGrid.id
      const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
      await axios.post(`${apiBase}/v3/grids`, newGrid, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      loadGrids()
    } catch (error) {
      console.error('Erreur duplication:', error)
    }
  }

  const filteredGrids = grids.filter((g) => filter === 'all' || g.status === filter)

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: 'default',
      published: 'success',
      archived: 'muted',
    } as const
    return <Badge variant={variants[status as keyof typeof variants] || 'default'}>{status}</Badge>
  }

  const getTypeLabel = (type: string) => {
    const labels = {
      weekly: 'Semaine',
      special: 'Spéciale',
      ramadan: 'Ramadan',
    }
    return labels[type as keyof typeof labels] || type
  }

  if (loading) {
    return <div className="text-center py-12">Chargement des grilles...</div>
  }

  return (
    <div className="space-y-4 md:space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Grilles de Programmes</h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Gérez vos grilles hebdomadaires, spéciales et Ramadan
          </p>
        </div>
        {onCreateGrid && (
          <Button 
            variant="primary" 
            onClick={onCreateGrid} 
            leftIcon={<Plus className="w-4 h-4" />}
            size="sm"
            className="w-full sm:w-auto"
          >
            <span className="hidden sm:inline">Nouvelle Grille</span>
            <span className="sm:hidden">Nouvelle</span>
          </Button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible">
        {(['all', 'draft', 'published', 'archived'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap',
              filter === f
                ? 'bg-amber-500 text-black shadow-md'
                : 'bg-surface text-primary hover:bg-surface-hover'
            )}
          >
            {f === 'all' ? 'Toutes' : f === 'draft' ? 'Brouillons' : f === 'published' ? 'Publiées' : 'Archivées'}
          </button>
        ))}
      </div>

      {/* Liste des grilles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {filteredGrids.length === 0 ? (
          <div className="col-span-full text-center py-12" style={{ color: 'var(--muted)' }}>
            Aucune grille {filter !== 'all' && `(${filter})`}
          </div>
        ) : (
          filteredGrids.map((grid) => (
            <Card key={grid.id} variant="elevated" hover className="p-4 sm:p-6 transition-all duration-200">
              <div className="flex items-start justify-between mb-3 sm:mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-lg font-bold mb-1 truncate" style={{ color: 'var(--text-primary)' }}>
                    {grid.name}
                  </h3>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {getStatusBadge(grid.status)}
                    <Badge variant="info" size="sm">
                      {getTypeLabel(grid.type)}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-4 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="truncate">
                    {new Date(grid.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} -{' '}
                    {new Date(grid.endDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                  </span>
                </div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>
                  Version {grid.version} • {new Date(grid.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onSelectGrid(grid.id)}
                  leftIcon={<Eye className="w-3 h-3 sm:w-4 sm:h-4" />}
                  className="flex-1 min-w-[120px]"
                >
                  <span className="hidden sm:inline">Ouvrir</span>
                  <span className="sm:hidden">Ouvrir</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDuplicate(grid)}
                  leftIcon={<Copy className="w-3 h-3 sm:w-4 sm:h-4" />}
                  title="Dupliquer"
                  className="hidden sm:inline-flex"
                />
                {grid.status === 'draft' && (
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={() => handlePublish(grid.id)}
                    leftIcon={<FileText className="w-3 h-3 sm:w-4 sm:h-4" />}
                    title="Publier"
                    className="hidden sm:inline-flex"
                  />
                )}
                {grid.status !== 'archived' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleArchive(grid.id)}
                    leftIcon={<Archive className="w-3 h-3 sm:w-4 sm:h-4" />}
                    title="Archiver"
                    className="hidden sm:inline-flex"
                  />
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default GridSelector

