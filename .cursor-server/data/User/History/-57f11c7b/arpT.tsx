import React, { useEffect, useState } from 'react'
import { Card, Button, Badge, Modal } from './ui'
import { Calendar, Copy, Archive, Eye, Plus, FileText, Edit, Trash2, MoreVertical, Moon, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'
import apiClient from '../lib/api'
import { getApiBaseURL } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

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

interface RamadanTemplate {
  id: string
  name: string
  type: 'WEEK' | 'FRIDAY' | 'WEEKEND' | 'COMMERCIAL' | 'FALLBACK'
  description: string
  programsCount: number
}

const GridSelector: React.FC<GridSelectorProps> = ({ onSelectGrid, onCreateGrid }) => {
  const { user } = useAuth()
  const [grids, setGrids] = useState<Grid[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all')
  const [editingGrid, setEditingGrid] = useState<Grid | null>(null)
  const [deletingGrid, setDeletingGrid] = useState<Grid | null>(null)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [showRamadanTemplates, setShowRamadanTemplates] = useState(false)
  const [ramadanTemplates, setRamadanTemplates] = useState<RamadanTemplate[]>([])
  const [creatingFromTemplate, setCreatingFromTemplate] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    type: 'weekly' as 'weekly' | 'special' | 'ramadan',
    startDate: '',
    endDate: '',
  })
  const [templateForm, setTemplateForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
    templateType: 'WEEK' as 'WEEK' | 'FRIDAY' | 'WEEKEND' | 'COMMERCIAL' | 'FALLBACK',
    applyToWeek: false,
    overwriteExisting: false,
  })

  useEffect(() => {
    loadGrids()
    if (showRamadanTemplates) {
      loadRamadanTemplates()
    }
  }, [showRamadanTemplates])

  const loadRamadanTemplates = async () => {
    if (!user) return
    
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('Token d\'authentification manquant')
      }
      
      const response = await fetch(`${getApiBaseURL()}/api/v3/ramadan/templates`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des templates')
      }

      const data = await response.json()
      setRamadanTemplates(data)
    } catch (error: any) {
      console.error('Erreur chargement templates:', error)
      toast.error('Erreur lors du chargement des templates Ramadan')
    }
  }

  const handleCreateFromTemplate = async () => {
    if (!templateForm.name || !templateForm.startDate || !templateForm.endDate) {
      toast.error('Veuillez remplir tous les champs')
      return
    }

    if (!user) {
      toast.error('Vous devez être connecté')
      return
    }

    setCreatingFromTemplate(templateForm.templateType)

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        toast.error('Token d\'authentification manquant')
        return
      }
      
      // 1. Créer la grille
      const gridResponse = await fetch(`${getApiBaseURL()}/v3/grids`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: templateForm.name,
          type: 'RAMADAN',
          startDate: new Date(templateForm.startDate).toISOString(),
          endDate: new Date(templateForm.endDate).toISOString(),
          status: 'DRAFT',
        }),
      })

      if (!gridResponse.ok) {
        const error = await gridResponse.json()
        throw new Error(error.error || 'Erreur lors de la création de la grille')
      }

      const newGrid = await gridResponse.json()

      // 2. Appliquer le template
      const templateResponse = await fetch(`${getApiBaseURL()}/api/v3/ramadan/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          gridId: newGrid.id,
          templateType: templateForm.templateType,
          startDate: templateForm.startDate,
          endDate: templateForm.endDate,
          overwriteExisting: templateForm.overwriteExisting,
          applyToWeek: templateForm.applyToWeek,
        }),
      })

      if (!templateResponse.ok) {
        const error = await templateResponse.json()
        throw new Error(error.error || 'Erreur lors de l\'application du template')
      }

      const result = await templateResponse.json()

      toast.success(
        `Grille "${templateForm.name}" créée avec ${result.programsCreated || result.summary?.totalProgramsCreated || 0} programme(s) !`
      )

      // Réinitialiser le formulaire
      setTemplateForm({
        name: '',
        startDate: '',
        endDate: '',
        templateType: 'WEEK',
        applyToWeek: false,
        overwriteExisting: false,
      })
      setShowRamadanTemplates(false)

      // Recharger les grilles et sélectionner la nouvelle
      await loadGrids()
      setTimeout(() => {
        onSelectGrid(newGrid.id)
      }, 500)
    } catch (error: any) {
      console.error('Erreur création depuis template:', error)
      toast.error(error.message || 'Erreur lors de la création de la grille')
    } finally {
      setCreatingFromTemplate(null)
    }
  }

  const loadGrids = async () => {
    // Vérifier qu'un token existe avant de charger les grilles
    const token = localStorage.getItem('token')
    if (!token) {
      console.log('⚠️ Aucun token disponible, arrêt du chargement des grilles')
      setLoading(false)
      return
    }

    try {
      // Utiliser apiClient qui gère automatiquement le bon baseURL
      const response = await apiClient.get('/v3/grids', {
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
      await apiClient.post(`/v3/grids/${gridId}/publish`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      loadGrids()
    } catch (error) {
      console.error('Erreur publication:', error)
    }
  }

  const handleArchive = async (gridId: string) => {
    try {
      await apiClient.post(`/v3/grids/${gridId}/archive`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      loadGrids()
    } catch (error) {
      console.error('Erreur archivage:', error)
    }
  }

  const handleDuplicate = async (grid: Grid) => {
    try {
      const { id, ...newGrid } = grid
      const gridToCreate = {
        ...newGrid,
        name: `${grid.name} (copie)`,
        status: 'draft' as const,
        version: 1,
      }
      await apiClient.post('/v3/grids', gridToCreate, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      toast.success('Grille dupliquée avec succès')
      loadGrids()
    } catch (error: any) {
      console.error('Erreur duplication:', error)
      toast.error(error.response?.data?.error || 'Erreur lors de la duplication')
    }
  }

  const handleEdit = (grid: Grid) => {
    setEditingGrid(grid)
    setEditForm({
      name: grid.name,
      type: grid.type,
      startDate: grid.startDate.split('T')[0], // Extraire la date sans l'heure
      endDate: grid.endDate.split('T')[0],
    })
  }

  const handleUpdate = async () => {
    if (!editingGrid) return

    try {
      // Convertir le type pour l'API (backend attend WEEKLY, DAILY, SPECIAL, RAMADAN)
      const typeMap: Record<string, string> = {
        weekly: 'WEEKLY',
        special: 'SPECIAL',
        ramadan: 'RAMADAN',
      }
      
      const updateData = {
        name: editForm.name,
        type: typeMap[editForm.type] || 'WEEKLY',
        startDate: editForm.startDate,
        endDate: editForm.endDate,
      }

      await apiClient.put(`/v3/grids/${editingGrid.id}`, updateData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      
      toast.success('Grille modifiée avec succès')
      setEditingGrid(null)
      loadGrids()
    } catch (error: any) {
      console.error('Erreur modification:', error)
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Erreur lors de la modification'
      toast.error(errorMessage)
    }
  }

  const handleDelete = async () => {
    if (!deletingGrid) return

    try {
      await apiClient.delete(`/v3/grids/${deletingGrid.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      
      toast.success('Grille supprimée avec succès')
      setDeletingGrid(null)
      loadGrids()
    } catch (error: any) {
      console.error('Erreur suppression:', error)
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Erreur lors de la suppression'
      toast.error(errorMessage)
    }
  }

  const filteredGrids = grids.filter((g) => filter === 'all' || g.status === filter)

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'success' | 'info'> = {
      draft: 'default',
      published: 'success',
      archived: 'info',
    }
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>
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
        <div className="flex gap-2 flex-wrap">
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
          <Button 
            variant="outline" 
            onClick={() => setShowRamadanTemplates(true)} 
            leftIcon={<Moon className="w-4 h-4" />}
            size="sm"
            className="w-full sm:w-auto bg-purple-50 hover:bg-purple-100 border-purple-300 text-purple-700"
          >
            <span className="hidden sm:inline">🌙 Template Ramadan</span>
            <span className="sm:hidden">🌙 Template</span>
          </Button>
        </div>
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
            <Card 
              key={grid.id} 
              variant="elevated" 
              hover 
              className="p-4 sm:p-6 transition-all duration-200"
            >
              <div 
                className="cursor-pointer mb-3"
                onClick={() => onSelectGrid(grid.id)}
              >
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

                <div className="space-y-2 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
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
              </div>

              <div 
                className="flex flex-wrap gap-2 mt-4 pt-4 border-t-2"
                style={{ borderColor: 'var(--border)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="primary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectGrid(grid.id)
                  }}
                  leftIcon={<Eye className="w-4 h-4" />}
                  className="flex-1 min-w-[100px] font-semibold"
                >
                  Ouvrir
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEdit(grid)
                  }}
                  leftIcon={<Edit className="w-4 h-4" />}
                  title="Modifier la grille"
                  className="font-medium hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-400"
                >
                  <span className="hidden sm:inline">Modifier</span>
                  <span className="sm:hidden">Mod.</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDuplicate(grid)
                  }}
                  leftIcon={<Copy className="w-4 h-4" />}
                  title="Dupliquer la grille"
                  className="font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-400"
                >
                  <span className="hidden sm:inline">Dupliquer</span>
                  <span className="sm:hidden">Copier</span>
                </Button>
                {grid.status === 'draft' && (
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handlePublish(grid.id)
                    }}
                    leftIcon={<FileText className="w-4 h-4" />}
                    title="Publier la grille"
                    className="font-medium"
                  >
                    <span className="hidden sm:inline">Publier</span>
                    <span className="sm:hidden">Pub.</span>
                  </Button>
                )}
                {grid.status !== 'archived' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleArchive(grid.id)
                    }}
                    leftIcon={<Archive className="w-4 h-4" />}
                    title="Archiver la grille"
                    className="font-medium hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <span className="hidden sm:inline">Archiver</span>
                    <span className="sm:hidden">Arch.</span>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeletingGrid(grid)
                  }}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                  title="Supprimer la grille"
                  className="font-medium text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <span className="hidden sm:inline">Supprimer</span>
                  <span className="sm:hidden">Suppr.</span>
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Modale de modification */}
      <Modal
        isOpen={!!editingGrid}
        onClose={() => setEditingGrid(null)}
        title="Modifier la grille"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Nom de la grille
            </label>
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border bg-surface text-primary"
              placeholder="Nom de la grille"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Type
            </label>
            <select
              value={editForm.type}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value as 'weekly' | 'special' | 'ramadan' })}
              className="w-full px-3 py-2 rounded-lg border bg-surface text-primary"
            >
              <option value="weekly">Semaine</option>
              <option value="special">Spéciale</option>
              <option value="ramadan">Ramadan</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Date de début
              </label>
              <input
                type="date"
                value={editForm.startDate}
                onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border bg-surface text-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Date de fin
              </label>
              <input
                type="date"
                value={editForm.endDate}
                onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border bg-surface text-primary"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => setEditingGrid(null)}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={handleUpdate}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modale Templates Ramadan */}
      <Modal
        isOpen={showRamadanTemplates}
        onClose={() => {
          setShowRamadanTemplates(false)
          setTemplateForm({
            name: '',
            startDate: '',
            endDate: '',
            templateType: 'WEEK',
            applyToWeek: false,
            overwriteExisting: false,
          })
        }}
        title="🌙 Créer une grille depuis un template Ramadan"
        size="lg"
      >
        <div className="space-y-6">
          {/* Informations de la grille */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Nom de la grille *
              </label>
              <input
                type="text"
                value={templateForm.name}
                onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border bg-surface text-primary"
                placeholder="Ex: Grille Ramadan Semaine 1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Date de début *
                </label>
                <input
                  type="date"
                  value={templateForm.startDate}
                  onChange={(e) => setTemplateForm({ ...templateForm, startDate: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border bg-surface text-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Date de fin *
                </label>
                <input
                  type="date"
                  value={templateForm.endDate}
                  onChange={(e) => setTemplateForm({ ...templateForm, endDate: e.target.value })}
                  min={templateForm.startDate}
                  className="w-full px-4 py-2 rounded-lg border bg-surface text-primary"
                />
              </div>
            </div>
          </div>

          {/* Sélection du template */}
          <div>
            <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-primary)' }}>
              Template à appliquer *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ramadanTemplates.map((template) => (
                <div
                  key={template.id}
                  onClick={() => setTemplateForm({ ...templateForm, templateType: template.type })}
                  className={cn(
                    "border-2 rounded-lg p-4 cursor-pointer transition-all",
                    templateForm.templateType === template.type
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                      : "border-gray-200 hover:border-purple-300"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">
                      {template.type === 'WEEK' && '📅'}
                      {template.type === 'FRIDAY' && '🕌'}
                      {template.type === 'WEEKEND' && '🎉'}
                      {template.type === 'COMMERCIAL' && '💰'}
                      {template.type === 'FALLBACK' && '⚠️'}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-sm mb-1">{template.name}</h4>
                      <p className="text-xs text-gray-600 mb-2">{template.description}</p>
                      <div className="text-xs text-gray-500">
                        📺 {template.programsCount} programmes
                      </div>
                    </div>
                    {templateForm.templateType === template.type && (
                      <div className="text-purple-600">✓</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg p-4">
            {templateForm.templateType === 'WEEK' && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="applyWeek"
                  checked={templateForm.applyToWeek}
                  onChange={(e) => setTemplateForm({ ...templateForm, applyToWeek: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <label htmlFor="applyWeek" className="text-sm" style={{ color: 'var(--text-primary)' }}>
                  Appliquer tous les templates de la semaine (Semaine + Vendredi + Week-end)
                </label>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="overwrite"
                checked={templateForm.overwriteExisting}
                onChange={(e) => setTemplateForm({ ...templateForm, overwriteExisting: e.target.checked })}
                className="w-4 h-4 text-purple-600"
              />
              <label htmlFor="overwrite" className="text-sm" style={{ color: 'var(--text-primary)' }}>
                Remplacer les programmes existants (si la grille existe déjà)
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <Button
              variant="outline"
              onClick={() => {
                setShowRamadanTemplates(false)
                setTemplateForm({
                  name: '',
                  startDate: '',
                  endDate: '',
                  templateType: 'WEEK',
                  applyToWeek: false,
                  overwriteExisting: false,
                })
              }}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateFromTemplate}
              disabled={!templateForm.name || !templateForm.startDate || !templateForm.endDate || !!creatingFromTemplate}
              className="bg-purple-600 hover:bg-purple-700"
              leftIcon={creatingFromTemplate ? <Loader2 className="w-4 h-4 animate-spin" /> : <Moon className="w-4 h-4" />}
            >
              {creatingFromTemplate ? 'Création...' : 'Créer la grille'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modale de suppression */}
      <Modal
        isOpen={!!deletingGrid}
        onClose={() => setDeletingGrid(null)}
        title="Supprimer la grille"
      >
        <div className="space-y-4">
          <p style={{ color: 'var(--text-secondary)' }}>
            Êtes-vous sûr de vouloir supprimer la grille <strong>{deletingGrid?.name}</strong> ?
          </p>
          <p className="text-sm text-red-500">
            ⚠️ Cette action est irréversible. Tous les programmes associés seront également supprimés.
          </p>
          <div className="flex gap-2 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => setDeletingGrid(null)}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600"
            >
              Supprimer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default GridSelector

