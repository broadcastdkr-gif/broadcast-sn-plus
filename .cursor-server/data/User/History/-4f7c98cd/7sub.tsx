import React, { useEffect, useMemo, useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { Modal, Loading, Button } from './ui'
import Header from './Header'
import LegendBar from './LegendBar'
import DayView from '../legacy/DayView'
import WeekAgendaModern from './WeekAgendaModern'
import ProgramFormModern, { DEFAULT_CATEGORIES, RELIGIOUS_CATEGORIES, GENERAL_CATEGORIES } from './ProgramFormModern'
import Login from '../legacy/Login'
import Dashboard from './Dashboard'
import KeyboardShortcutsHelp from './KeyboardShortcutsHelp'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { exportToCSV, exportToJSON, importFromJSON } from '../lib/export'
import { DAYS, START_HOUR, END_HOUR } from '../legacy/config'
import {
  saveProgramsToCloud,
  loadProgramsFromCloud,
  onGlobalGrilleChange,
  onAuthChange,
} from '../legacy/lib/firebase.js'
import { syncToFirebaseBestEffort, type CloudSyncResult } from '../lib/firebaseSync'
import { logoutUser } from '../hooks/useAuth'
import { exportWeekToPdf, exportDayToPdf } from '../legacy/lib/pdf.js'
import { useUIModeStore } from '../lib/uiModeStore'
import { loadCategories, savePrograms, saveCategories } from '../legacy/lib/storage.js'
import { detectConflicts, computeFreeTime } from '../legacy/lib/schedule.js'
import toast from 'react-hot-toast'

// Composants V3
import GridSelector from './GridSelector'
import CoordinationHub from './CoordinationHub'
import ShiftLogForm from './ShiftLogForm'
import BroadcastReportView from './BroadcastReportView'
import SettingsTelegram from './SettingsTelegram'
import AuditHistoryView from './AuditHistoryView'
import { useAuth } from '../hooks/useAuth'
import axios from 'axios'
import { getApiBaseURL } from '../lib/api'
import { LayoutDashboard, Grid3x3, MessageSquare, FileText, Settings, LogOut, Calendar, ChevronLeft, ChevronRight, Plus, History, Moon } from 'lucide-react'
import RegieOnAirView from './regie/RegieOnAirView'
import RamadanTemplateSelector from './RamadanTemplateSelector'
import '../styles/regie.css'
import { cn } from '../lib/utils'
import { useDeviceDetection } from '../hooks/useDeviceDetection'
import MobileAppWrapper from './mobile/MobileAppWrapper'

// Types
export interface Program {
  id: string
  title: string
  category?: string
  categoryId?: string
  typeDiffusion?: string
  type?: "LIVE" | "REPLAY" | "PAD" | "ADS" | "SPECIAL"
  start: string
  end?: string
  duration: number
  description?: string
  days: string[]
  opStatus?: "PLANNED" | "CONFIRMED" | "IN_PRODUCTION" | "READY" | "ON_AIR" | "DONE" | "CANCELED" | "DELAYED" | "OVERRUN" | "SKIPPED" | "MANUAL_OVERRIDE"
  color?: string
  adsRequired?: boolean
  gridId?: string
}

interface Filters {
  search: string
  type: string
  category: string
}

type Conflicts = {
  total?: number
  ids?: Set<string>
  byDay: Record<string, { ids: Set<string> } | undefined>
}

type FreeInfo = Record<string, {
  scheduledMinutes: number
  freeMinutes: number
  freeSlots?: string[]
}> & {
  totalScheduledMinutes?: number
  totalFreeMinutes?: number
}

type LegendCategory = { id: string; name: string; color?: string }

type ViewModeV3 = "grids" | "week" | "day" | "dashboard" | "coordination" | "shiftlog" | "report" | "settings" | "audit"

const AppModernV3: React.FC = () => {
  const { user, loading: authLoading, userRole } = useAuth()
  const { mode: uiMode } = useUIModeStore()
  const device = useDeviceDetection()

  /**
   * Helper pour synchroniser Firebase de manière non bloquante (best effort)
   * 
   * IMPORTANT : Cette fonction ne doit être appelée qu'APRÈS succès de l'API backend.
   * Elle ne bloque jamais l'application et ne lance jamais d'exception.
   * 
   * @deprecated Utilisez directement syncToFirebaseBestEffort() à la place
   */
  const saveToCloud = async (programsToSave: Program[]) => {
    // Utiliser la fonction helper centralisée
    await syncToFirebaseBestEffort(programsToSave)
    // Ne pas retourner de valeur - cette fonction est fire-and-forget
  }
  const [programs, setPrograms] = useState<Program[]>([])
  const [currentGridId, setCurrentGridId] = useState<string | null>(null)
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return (localStorage.getItem("grille-theme") as "light" | "dark") || "dark"
    } catch {
      return "dark"
    }
  })
  const [booting, setBooting] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Program | null>(null)
  const [categoryStyles, setCategoryStyles] = useState<Record<string, string>>(
    () => {
      const stored = loadCategories()
      return Array.isArray(stored) ? {} : stored || {}
    }
  )
  const [filters, setFilters] = useState<Filters>({
    search: "",
    type: "ALL",
    category: "ALL",
  })
  const [viewMode, setViewMode] = useState<ViewModeV3>("grids")
  const [selectedDay, setSelectedDay] = useState<string>(DAYS[0])
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)
  const [showShiftLog, setShowShiftLog] = useState(false)
  const [showCreateGridModal, setShowCreateGridModal] = useState(false)
  const [showRamadanTemplateSelector, setShowRamadanTemplateSelector] = useState(false)
  const [newGridData, setNewGridData] = useState({
    name: '',
    type: 'weekly' as 'weekly' | 'special' | 'ramadan',
    startDate: '',
    endDate: '',
  })
  const [deletedPrograms, setDeletedPrograms] = useState<Array<{ program: Program; timestamp: number }>>([])

  // 🔐 Auth + chargement initial
  useEffect(() => {
    let unsub: () => void = () => {}
    ;(async () => {
      unsub = await onAuthChange(async (u: any) => {
        if (u) {
          toast.success(`Connecté : ${u.displayName || u.email}`)
          
          // Obtenir un JWT depuis le backend pour l'API V3
          try {
            const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
            const authResponse = await axios.post(
              `${apiBase}/v3/auth/login`,
              {
                email: u.email,
                uid: u.uid,
              },
              {
                timeout: 30000, // 30 secondes
              }
            )
            if (authResponse.data.token) {
              localStorage.setItem('token', authResponse.data.token)
            }
          } catch (error) {
            console.error('Erreur authentification V3:', error)
            // Continuer même si l'auth V3 échoue
          }
          
          // En mode V3, PostgreSQL est la source de vérité
          // Ne pas charger depuis Firebase au démarrage - attendre le chargement depuis le backend
          // Firebase sera utilisé uniquement pour la synchronisation après les opérations backend
          // Les programmes seront chargés automatiquement quand currentGridId sera défini
          
          // Initialiser avec un tableau vide - les programmes seront chargés depuis le backend
          setPrograms([])

          // 🔄 écoute temps réel Firebase (non bloquant)
          // DÉSACTIVÉ en mode V3 car PostgreSQL est la source de vérité
          // Firebase est utilisé uniquement pour la synchronisation, pas comme source principale
          // Le listener Firebase pourrait écraser les modifications récentes du backend
          // const unsubscribeRealtime = onGlobalGrilleChange((newData: any[]) => {
          //   // Désactivé en mode V3 - PostgreSQL est la source de vérité
          // });

          // Nettoyer l'abonnement si nécessaire (stocké pour cleanup ultérieur)
          if (typeof unsubscribeRealtime === "function") {
            // Le cleanup sera fait automatiquement par React si le composant se démonte
          }
        } else {
          setPrograms([])
        }
        setBooting(false)
      })
    })()
    return () => unsub()
  }, [])

  // Fonction pour charger les programmes V3
  // Éviter les chargements multiples simultanés
  const loadingProgramsRef = React.useRef<Set<string>>(new Set())
  
  const loadProgramsV3 = React.useCallback(async (gridId: string, showToast: boolean = false) => {
    // Éviter les chargements multiples pour la même grille
    if (loadingProgramsRef.current.has(gridId)) {
      console.log(`⏸️ Chargement déjà en cours pour la grille ${gridId}`)
      return
    }
    
    loadingProgramsRef.current.add(gridId)
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        console.error('⚠️ Pas de token disponible pour charger les programmes')
        return
      }
      
      const apiBase = getApiBaseURL()
      // Récupérer TOUS les programmes (pas de pagination)
      // Utiliser un limit très élevé pour récupérer tous les programmes en une seule requête
      const response = await axios.get(`${apiBase}/v3/grids/${gridId}/programs`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page: 1,
          limit: 1000 // Limite élevée pour récupérer tous les programmes
        },
        timeout: 30000, // 30 secondes
      })
      
      // L'API retourne des données paginées : { data: [...], total: number, page: number, limit: number }
      const programsData = Array.isArray(response.data) ? response.data : (response.data?.data || [])
      
      console.log(`📥 Programmes reçus: ${programsData.length} sur ${response.data?.pagination?.total || '?'} total`)
      
      // Convertir les programmes V3 en format compatible
      const converted: Program[] = programsData.map((p: any) => {
        // Normaliser typeDiffusion
        let normalizedTypeDiffusion = p.typeDiffusion || p.type
        // Fusionner Replay vers Rediffusion
        if (normalizedTypeDiffusion === 'Replay' || normalizedTypeDiffusion === 'REPLAY') {
          normalizedTypeDiffusion = 'Rediffusion'
        }
        // Normaliser "Autre" vers "PAD"
        if (normalizedTypeDiffusion === 'Autre' || normalizedTypeDiffusion === 'AUTRE') {
          normalizedTypeDiffusion = 'PAD'
        }
        
        return {
          id: p.id,
          title: p.title,
          category: p.category || p.categoryId || "Divers",
          categoryId: p.categoryId,
          type: p.type,
          typeDiffusion: normalizedTypeDiffusion,
          start: p.startTime,
          end: p.endTime,
          duration: p.durationMin,
          description: p.description || "",
          days: Array.isArray(p.days) ? p.days.map((d: number) => {
            // Convertir les jours numériques (0-6) en noms de jours
            const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
            return dayNames[d] || DAYS[d] || DAYS[0]
          }) : [],
          opStatus: p.opStatus,
          color: p.color,
          adsRequired: p.adsRequired,
          gridId: p.gridId,
        }
      })
      
      // Toujours mettre à jour avec les données du backend (source de vérité)
      // La comparaison précédente pouvait empêcher la mise à jour si Firebase avait chargé des données obsolètes
      console.log(`📥 ${converted.length} programme(s) chargé(s) depuis PostgreSQL`)
      setPrograms(converted)
      
      // NE PAS synchroniser automatiquement vers Firebase ici pour éviter les boucles infinies
      // La synchronisation vers Firebase doit être faite manuellement via le bouton "Sauvegarder dans le cloud"
      // ou lors de la création/modification de programmes spécifiques
      
      // Afficher le toast seulement si demandé explicitement
      if (showToast) {
        toast.success(`${converted.length} programme(s) chargé(s)`)
      }
    } catch (error: any) {
      // Gestion spéciale pour les erreurs 401 (non authentifié)
      if (error.response?.status === 401) {
        console.log('⚠️ Token invalide ou expiré, arrêt du chargement des programmes')
        // Nettoyer le token invalide
        localStorage.removeItem('token')
        localStorage.removeItem('localUser')
        toast.error('Session expirée, veuillez vous reconnecter')
        return
      }
      console.error('Erreur chargement programmes V3:', error)
      toast.error(error.response?.data?.error || 'Erreur lors du chargement des programmes')
    } finally {
      // Retirer de la liste des chargements en cours
      loadingProgramsRef.current.delete(gridId)
    }
  }, [])

  // Charger automatiquement la grille officielle par défaut
  useEffect(() => {
    if (user && !currentGridId && viewMode === "grids") {
      // Charger les grilles et sélectionner la grille officielle
      const loadDefaultGrid = async () => {
        try {
          const token = localStorage.getItem('token')
          if (!token) {
            console.log('⚠️ Aucun token disponible pour charger la grille par défaut')
            return
          }
          
          const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
          const response = await axios.get(`${apiBase}/v3/grids`, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 30000, // 30 secondes
          })
          
          // Chercher la grille officielle (weekly et published)
          const officialGrid = response.data.find(
            (g: any) => g.type === 'weekly' && g.status === 'published' && g.name.includes('Officielle')
          ) || response.data.find(
            (g: any) => g.type === 'weekly' && g.status === 'published'
          ) || response.data[0]
          
          if (officialGrid) {
            setCurrentGridId(officialGrid.id)
            setViewMode("week")
            loadProgramsV3(officialGrid.id, true)
          }
        } catch (error: any) {
          // Ignorer les erreurs d'annulation de requête (ECONNABORTED)
          if (error.code === 'ECONNABORTED' || error.message === 'Request aborted' || error.name === 'CanceledError') {
            console.log('Requête annulée (normal si navigation rapide)')
            return
          }
          // Gestion spéciale pour les erreurs 401 (non authentifié)
          if (error.response?.status === 401) {
            console.log('⚠️ Token invalide ou expiré, arrêt du chargement de la grille par défaut')
            // Nettoyer le token invalide
            localStorage.removeItem('token')
            localStorage.removeItem('localUser')
            return
          }
          // Gestion spéciale pour les erreurs 429
          if (error.response?.status === 429) {
            const retryAfter = error.response.headers['retry-after'] || 5
            console.log(`⏳ Rate limit atteint, réessai dans ${retryAfter} secondes...`)
            // Retry après le délai
            setTimeout(() => {
              loadDefaultGrid()
            }, parseInt(retryAfter) * 1000)
            return
          }
          console.error('Erreur chargement grille par défaut:', error)
        }
      }
      
      loadDefaultGrid()
    }
  }, [user, currentGridId, viewMode, loadProgramsV3])

  // Charger les programmes V3 si une grille est sélectionnée
  // Charger même en mode "grids" pour avoir les données prêtes quand l'utilisateur change de vue
  const lastLoadedGridId = React.useRef<string | null>(null)
  const lastLoadTime = React.useRef<number>(0)
  
  useEffect(() => {
    if (!currentGridId) return
    
    // Éviter les chargements multiples pour la même grille dans un court délai (debounce)
    const now = Date.now()
    if (lastLoadedGridId.current === currentGridId && (now - lastLoadTime.current) < 2000) {
      return // Ne pas recharger si déjà chargé il y a moins de 2 secondes
    }
    
    lastLoadedGridId.current = currentGridId
    lastLoadTime.current = now
    
    // Charger les programmes dès qu'une grille est sélectionnée
    // Afficher le toast seulement si on n'est pas en mode "grids" (pour éviter le spam)
    loadProgramsV3(currentGridId, viewMode !== "grids")
  }, [currentGridId, viewMode, loadProgramsV3])

  // 🔄 Rafraîchissement automatique des programmes toutes les 30 secondes
  useEffect(() => {
    if (!currentGridId || viewMode === "grids") return

    const interval = setInterval(() => {
      // Ne pas recharger si déjà chargé récemment (éviter les doublons)
      const now = Date.now()
      if (lastLoadedGridId.current === currentGridId && (now - lastLoadTime.current) < 5000) {
        return // Ne pas recharger si déjà chargé il y a moins de 5 secondes
      }
      lastLoadTime.current = now
      loadProgramsV3(currentGridId, false) // Pas de toast lors du rechargement automatique
    }, 30000) // 30 secondes

    return () => clearInterval(interval)
  }, [currentGridId, viewMode, loadProgramsV3])

  // 💾 Sauvegarde locale
  useEffect(() => {
    if (!booting && programs.length) savePrograms(programs)
  }, [programs, booting])

  // 🔄 Mise à jour des catégories
  useEffect(() => {
    const refresh = () => {
      const stored = loadCategories()
      setCategoryStyles(Array.isArray(stored) ? {} : stored || {})
    }
    refresh()
    window.addEventListener("grille:categories-updated", refresh)
    return () =>
      window.removeEventListener("grille:categories-updated", refresh)
  }, [])

  // 🎨 Gestion du thème
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("dark", theme === "dark")
      localStorage.setItem("grille-theme", theme)
    } catch { /* noop */ }
  }, [theme])

  // 🧮 Calculs principaux
  const conflicts: Conflicts = useMemo(() => detectConflicts(programs) as Conflicts, [programs])
  const freeInfo: FreeInfo = useMemo(
    () => computeFreeTime(programs, { startHour: START_HOUR, endHour: END_HOUR }) as FreeInfo,
    [programs]
  )

  // 📋 Catégories disponibles
  const availableCategories = useMemo(() => {
    const fromStyles = Object.keys(categoryStyles || {})
    const fromPrograms = programs.map((p) => p.category).filter(Boolean)
    return Array.from(new Set([...fromStyles, ...fromPrograms])).sort((a, b) =>
      a.localeCompare(b, "fr", { sensitivity: "base" })
    )
  }, [categoryStyles, programs])

  // 🔶 Légende: objets {id,name,color}
  const legendCategories: LegendCategory[] = useMemo(
    () =>
      availableCategories.map((name) => ({
        id: name,
        name,
        color: categoryStyles?.[name],
      })),
    [availableCategories, categoryStyles]
  )

  // 🔍 Filtres appliqués - Recherche améliorée
  const visibleIds = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase()
    return new Set(
      programs
        .filter((p) => {
          if (!p?.id) return false
          
          // Filtres type et catégorie
          const matchesType =
            filters.type === "ALL" || p.typeDiffusion === filters.type
          const matchesCategory =
            filters.category === "ALL" || p.category === filters.category
          if (!matchesType || !matchesCategory) return false
          
          // Recherche améliorée
          if (!searchTerm) return true
          
          // Recherche par tags spéciaux (Ramadan)
          const description = p.description || ''
          const flagsMatch = description.match(/\[RAMADAN_FLAGS\]([\s\S]*?)\[\/RAMADAN_FLAGS\]/)
          let flags: any = null
          if (flagsMatch) {
            try {
              flags = JSON.parse(flagsMatch[1])
            } catch {
              // Ignorer les erreurs de parsing
            }
          }
          
          if (searchTerm.includes('🌙') || searchTerm.includes('ramadan')) {
            if (!flags || !flags.isRamadan) {
              // Fallback: chercher dans le titre/description
              if (!p.title.toLowerCase().includes('ramadan') && 
                  !description.toLowerCase().includes('ramadan')) {
                return false
              }
            }
          }
          
          if (searchTerm.includes('🔴') || searchTerm.includes('critique')) {
            if (flags) {
              if (!flags.isCritical) return false
            } else {
              // Fallback: chercher dans le titre/description
              const criticalTerms = ['iftar', 'tarawih', 'suhur', 'fajr', 'critique']
              const hasCriticalTerm = criticalTerms.some(term =>
                p.title.toLowerCase().includes(term) || 
                description.toLowerCase().includes(term)
              )
              if (!hasCriticalTerm) return false
            }
          }
          
          if (searchTerm.includes('⭐') || searchTerm.includes('événement')) {
            if (flags) {
              if (!flags.isEvent) return false
            } else {
              // Fallback: chercher dans le titre/description
              const eventTerms = ['plateau', 'direct', 'événement', 'spécial']
              const hasEventTerm = eventTerms.some(term =>
                p.title.toLowerCase().includes(term) || 
                description.toLowerCase().includes(term)
              )
              if (!hasEventTerm) return false
            }
          }
          
          if (searchTerm.includes('💰') || searchTerm.includes('commercial')) {
            if (flags) {
              if (!flags.isCommercial) return false
            } else {
              // Fallback: chercher dans le titre/description
              const commercialTerms = ['commercial', 'sponsor', 'publicité', 'pub']
              const hasCommercialTerm = commercialTerms.some(term =>
                p.title.toLowerCase().includes(term) || 
                description.toLowerCase().includes(term)
              )
              if (!hasCommercialTerm) return false
            }
          }
          
          // Recherche par horaire (format "14:30" ou "14h30")
          if (searchTerm.match(/^\d{1,2}[h:]\d{2}$/)) {
            const timeStr = searchTerm.replace('h', ':')
            const [searchH, searchM] = timeStr.split(':').map(Number)
            const [progH, progM] = (p.start || '00:00').split(':').map(Number)
            const searchMinutes = searchH * 60 + searchM
            const progMinutes = progH * 60 + progM
            // Recherche dans une plage de ±30 minutes
            if (Math.abs(searchMinutes - progMinutes) > 30) return false
          }
          
          // Recherche normale dans les champs
          const cleanSearchTerm = searchTerm.replace(/[🌙🔴⭐💰]/g, '').trim()
          if (!cleanSearchTerm) return true
          
          const searchFields = [
            p.title,
            p.description,
            p.category,
            p.typeDiffusion,
            p.start,
            p.end,
          ]
          
          // Recherche par mots-clés (tous les mots doivent être présents)
          const searchWords = cleanSearchTerm.split(/\s+/).filter(Boolean)
          const allWordsMatch = searchWords.every(word =>
            searchFields.some(field =>
              field && (field as string).toLowerCase().includes(word)
            )
          )
          
          return allWordsMatch
        })
        .map((p) => p.id)
    )
  }, [programs, filters])

  // 🧭 Gestion filtres
  const handleFiltersChange = (patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }

  // 🧩 CRUD
  const duplicateProgram = async (id: string) => {
    const source = programs.find((p) => p.id === id)
    if (!source) return

    try {
      const clone: Program = {
        ...source,
        id: crypto.randomUUID(),
        title: `${source.title || "Programme"} (copie)`,
      }

      // 1. Créer via l'API backend (PostgreSQL) d'abord
      if (currentGridId) {
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const apiBase = getApiBaseURL()
            const dayToNumber: Record<string, number> = {
              'Dimanche': 0, 'Lundi': 1, 'Mardi': 2, 'Mercredi': 3,
              'Jeudi': 4, 'Vendredi': 5, 'Samedi': 6,
            }
            const dayIndices = clone.days.map((d) => dayToNumber[d] ?? 1)
            
            const programData = {
              title: clone.title,
              category: clone.category || 'Divers',
              type: clone.typeDiffusion || 'Autre',
              startTime: clone.start,
              endTime: clone.end,
              durationMin: clone.duration || 60,
              dayIndices,
              description: clone.description || '',
              gridId: currentGridId,
            }

            const response = await axios.post(
              `${apiBase}/v3/grids/${currentGridId}/programs`,
              programData,
              { headers: { Authorization: `Bearer ${token}` } }
            )
            
            // Utiliser l'ID retourné par le backend
            clone.id = response.data.id
          } catch (apiError: any) {
            console.error('Erreur API lors de la duplication:', apiError)
            toast.error(apiError.response?.data?.error || 'Erreur lors de la duplication')
            return // Ne pas continuer si l'API échoue
          }
        }
      }

      // 2. Mettre à jour l'état local
      setPrograms((prev) => {
        const next = [...prev, clone]
        savePrograms(next)
        return next
      })

      // 3. Synchroniser Firebase APRÈS succès backend (best effort)
      if (currentGridId) {
        syncToFirebaseBestEffort([...programs, clone]).catch(() => {
          // Ignorer les erreurs Firebase - non bloquant
        })
      }

      toast.success("📄 Programme dupliqué")
    } catch (error: any) {
      console.error('Erreur lors de la duplication:', error)
      toast.error('Erreur lors de la duplication du programme')
    }
  }

  const upsert = async (p: Program) => {
    try {
      // Convertir les jours de noms vers indices numériques (0-6)
      // Dimanche = 0, Lundi = 1, ..., Samedi = 6
      const dayToNumber: Record<string, number> = {
        'Dimanche': 0,
        'Lundi': 1,
        'Mardi': 2,
        'Mercredi': 3,
        'Jeudi': 4,
        'Vendredi': 5,
        'Samedi': 6,
      }
      const dayIndices = p.days
        .map((dayName) => {
          // Si c'est déjà un nombre, le retourner directement
          if (typeof dayName === 'number' && dayName >= 0 && dayName <= 6) {
            return dayName
          }
          // Sinon, convertir depuis le nom du jour
          return dayToNumber[dayName]
        })
        .filter((idx) => idx !== undefined && idx !== null) as number[]
      
      // S'assurer que tous les jours sont des nombres purs (pas des chaînes)
      const normalizedDays = dayIndices.map(d => Number(d)).filter(d => !isNaN(d) && d >= 0 && d <= 6)
      
      // Vérifier qu'il y a au moins un jour valide
      if (normalizedDays.length === 0) {
        toast.error('Au moins un jour doit être sélectionné')
        return
      }
      
      // Supprimer les doublons
      const uniqueDays = [...new Set(normalizedDays)].sort()

      // Normaliser categoryId
      const normalizeCategoryId = (category: string): string => {
        if (!category) return 'other'
        return category.toLowerCase()
          .replace(/ & /g, '-')
          .replace(/ /g, '-')
          .replace(/é/g, 'e')
          .replace(/è/g, 'e')
          .replace(/[^a-z0-9-]/g, '')
      }

      // Mapper typeDiffusion vers type V3
      const mapType = (typeDiffusion: string | undefined): string => {
        if (!typeDiffusion) return 'PAD'
        const upper = typeDiffusion.toUpperCase()
        if (upper === 'LIVE' || upper === 'DIRECT') return 'LIVE'
        if (upper === 'REPLAY' || upper === 'REDIF' || upper === 'REDIFFUSION') return 'REPLAY'
        if (upper === 'ADS' || upper === 'PUBLICITE' || upper === 'PUB') return 'ADS'
        if (upper === 'SPECIAL' || upper === 'SPÉCIAL') return 'SPECIAL'
        if (upper === 'PLATEAU COMMERCIAL' || upper === 'PLATEAU-COMMERCIAL') return 'ADS' // Plateau commercial = ADS
        return 'PAD' // Par défaut
      }

      // Validation des champs requis avant envoi
      if (!p.start || !p.end) {
        toast.error('Les heures de début et de fin sont requises')
        return
      }
      
      // Vérifier que endTime > startTime
      if (p.end <= p.start) {
        toast.error('L\'heure de fin doit être après l\'heure de début')
        return
      }
      
      // Préparer les données pour l'API backend (tous les champs acceptés par la validation)
      const programData: any = {
        title: p.title || '',
        startTime: p.start,
        endTime: p.end,
        durationMin: p.duration || 60,
        days: uniqueDays, // Utiliser les jours normalisés et uniques
      }
      
      // Champs optionnels - seulement si définis
      if (p.category) {
        programData.category = p.category
      }
      if (p.categoryId || p.category) {
        programData.categoryId = p.categoryId || normalizeCategoryId(p.category || '')
      }
      if (p.type) {
        programData.type = p.type
      } else if (p.typeDiffusion) {
        programData.type = mapType(p.typeDiffusion)
      }
      if (p.typeDiffusion) {
        programData.typeDiffusion = p.typeDiffusion
      }
      if (p.description) {
        programData.description = p.description
      }
      if (p.opStatus) {
        programData.opStatus = p.opStatus
      }
      if (p.color) {
        programData.color = p.color
      }
      if (p.adsRequired !== undefined) {
        programData.adsRequired = p.adsRequired
      }

      const token = localStorage.getItem('token')
      
      // Si on a une grille active et un token, sauvegarder via l'API V3
      let apiSuccess = false
      if (currentGridId && token) {
        if (p.id && programs.find((x) => x.id === p.id)) {
          // Mise à jour d'un programme existant
          try {
            const apiBase = getApiBaseURL()
            // Ne pas envoyer gridId dans la mise à jour - le programme appartient déjà à une grille
            // Nettoyer les données : supprimer les champs undefined/null/vide pour éviter les erreurs de validation
            // Ne garder que les champs acceptés par la validation backend
            const allowedFields = ['title', 'startTime', 'endTime', 'durationMin', 'days', 'category', 'description', 'opStatus', 'type', 'typeDiffusion', 'categoryId', 'color', 'adsRequired']
            const cleanProgramData: any = {}
            for (const key of allowedFields) {
              if (programData[key] !== undefined && programData[key] !== null && programData[key] !== '') {
                cleanProgramData[key] = programData[key]
              }
            }
            
            // Vérifier que les champs requis sont présents
            if (!cleanProgramData.title || !cleanProgramData.startTime || !cleanProgramData.endTime || !cleanProgramData.days || cleanProgramData.days.length === 0) {
              toast.error('Champs requis manquants : titre, heures de début/fin, et au moins un jour')
              throw new Error('Champs requis manquants')
            }
            
            console.log('📤 Mise à jour programme - Données envoyées:', {
              id: p.id,
              ...cleanProgramData
            })
            
            const response = await axios.put(`${apiBase}/v3/programs/${p.id}`, cleanProgramData, {
              headers: { Authorization: `Bearer ${token}` },
              validateStatus: (status) => {
                // Ne pas rejeter pour les codes 2xx, 4xx, 5xx - on veut voir toutes les réponses
                return status >= 200 && status < 600
              }
            })
            
            console.log('📥 Réponse HTTP complète (mise à jour):', {
              status: response.status,
              statusText: response.statusText,
              data: response.data
            })
            
            // Si le statut n'est pas 2xx, c'est une erreur
            if (response.status < 200 || response.status >= 300) {
              console.error('❌ Erreur HTTP lors de la mise à jour:', response.status, response.data)
              throw new Error(`Erreur HTTP ${response.status}: ${JSON.stringify(response.data)}`)
            }
            
            console.log('✅ Réponse backend (mise à jour):', {
              id: response.data.id,
              title: response.data.title,
              hasData: !!response.data
            })
            
            // Mettre à jour l'ID et les données avec la réponse du serveur
            p.id = response.data.id
            // Synchroniser tous les champs avec la réponse du serveur
            if (response.data.startTime) p.start = response.data.startTime
            if (response.data.endTime) p.end = response.data.endTime
            if (response.data.durationMin) p.duration = response.data.durationMin
            if (response.data.type) p.type = response.data.type as Program['type']
            if (response.data.typeDiffusion) p.typeDiffusion = response.data.typeDiffusion
            if (response.data.category) p.category = response.data.category
            if (response.data.categoryId) p.categoryId = response.data.categoryId
            if (response.data.description !== undefined) p.description = response.data.description
            if (response.data.opStatus) p.opStatus = response.data.opStatus
            if (response.data.color) p.color = response.data.color
            if (response.data.adsRequired !== undefined) p.adsRequired = response.data.adsRequired
            apiSuccess = true
          } catch (apiError: any) {
            console.error('Erreur API lors de la mise à jour:', apiError)
            console.error('Données envoyées:', programData)
            console.error('Réponse erreur complète:', apiError.response?.data)
            // Afficher les détails de validation si disponibles
            const errorMessage = apiError.response?.data?.error || 'Erreur lors de la mise à jour du programme'
            const errorDetails = apiError.response?.data?.details
            if (errorDetails && Array.isArray(errorDetails)) {
              const detailsText = errorDetails.map((d: any) => {
                const field = d.field || d.path || 'champ'
                const msg = d.message || d.msg || 'erreur de validation'
                return `${field}: ${msg}`
              }).join('\n')
              toast.error(`${errorMessage}\n${detailsText}`, {
                duration: 6000,
              })
              console.error('Détails de validation:', errorDetails)
            } else {
              // Afficher le message d'erreur complet si disponible
              const fullError = apiError.response?.data?.message || apiError.message || errorMessage
              toast.error(fullError)
            }
            // Ne pas continuer si l'API échoue - les modifications ne seront pas persistées
            throw apiError
          }
        } else {
          // Création d'un nouveau programme
          try {
            const apiBase = getApiBaseURL()
            // Nettoyer les données : supprimer les champs undefined/null/vide pour éviter les erreurs de validation
            // Ne garder que les champs acceptés par la validation backend
            const allowedFields = ['title', 'startTime', 'endTime', 'durationMin', 'days', 'category', 'description', 'opStatus', 'type', 'typeDiffusion', 'categoryId', 'color', 'adsRequired']
            const cleanProgramData: any = {}
            for (const key of allowedFields) {
              const value = programData[key]
              // Pour les tableaux, vérifier qu'ils ne sont pas vides
              if (Array.isArray(value)) {
                if (value.length > 0) {
                  cleanProgramData[key] = value
                }
              } else if (value !== undefined && value !== null && value !== '') {
                cleanProgramData[key] = value
              }
            }
            
            // S'assurer que days est bien un tableau de nombres
            if (cleanProgramData.days && Array.isArray(cleanProgramData.days)) {
              cleanProgramData.days = cleanProgramData.days.map((d: any) => Number(d)).filter((d: number) => !isNaN(d) && d >= 0 && d <= 6)
              // Supprimer les doublons
              cleanProgramData.days = [...new Set(cleanProgramData.days)].sort()
            }
            
            // Vérifier que les champs requis sont présents
            if (!cleanProgramData.title || !cleanProgramData.startTime || !cleanProgramData.endTime || !cleanProgramData.days || cleanProgramData.days.length === 0) {
              toast.error('Champs requis manquants : titre, heures de début/fin, et au moins un jour')
              throw new Error('Champs requis manquants')
            }
            
            // Log de débogage pour voir exactement ce qui est envoyé
            console.log('📤 Données nettoyées envoyées au backend (création):', {
              ...cleanProgramData,
              days: cleanProgramData.days,
              daysType: typeof cleanProgramData.days[0],
              daysLength: cleanProgramData.days.length
            })
            
            const url = `${apiBase}/v3/grids/${currentGridId}/programs`
            console.log('🌐 URL de la requête POST:', url)
            console.log('🔑 Token présent:', !!token)
            
            const response = await axios.post(url, {
              ...cleanProgramData,
              // Ne pas envoyer gridId dans le body - il est dans l'URL
            }, {
              headers: { Authorization: `Bearer ${token}` },
              validateStatus: (status) => {
                // Ne pas rejeter pour les codes 2xx, 4xx, 5xx - on veut voir toutes les réponses
                return status >= 200 && status < 600
              }
            })
            
            console.log('📥 Réponse HTTP complète:', {
              status: response.status,
              statusText: response.statusText,
              data: response.data,
              headers: response.headers
            })
            
            // Si le statut n'est pas 2xx, c'est une erreur
            if (response.status < 200 || response.status >= 300) {
              console.error('❌ Erreur HTTP:', response.status, response.data)
              throw new Error(`Erreur HTTP ${response.status}: ${JSON.stringify(response.data)}`)
            }
            
            // Log de débogage pour vérifier la réponse
            console.log('✅ Réponse backend (création):', {
              id: response.data.id,
              title: response.data.title,
              hasData: !!response.data
            })
            
            // Utiliser l'ID retourné par le backend
            p.id = response.data.id
            // Synchroniser tous les champs avec la réponse du serveur
            if (response.data.startTime) p.start = response.data.startTime
            if (response.data.endTime) p.end = response.data.endTime
            if (response.data.durationMin) p.duration = response.data.durationMin
            if (response.data.type) p.type = response.data.type as Program['type']
            if (response.data.typeDiffusion) p.typeDiffusion = response.data.typeDiffusion
            if (response.data.category) p.category = response.data.category
            if (response.data.categoryId) p.categoryId = response.data.categoryId
            if (response.data.description !== undefined) p.description = response.data.description
            if (response.data.opStatus) p.opStatus = response.data.opStatus
            if (response.data.color) p.color = response.data.color
            if (response.data.adsRequired !== undefined) p.adsRequired = response.data.adsRequired
            // Convertir les jours numériques en noms de jours pour l'affichage
            if (Array.isArray(response.data.days)) {
              const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
              p.days = response.data.days.map((d: number) => dayNames[d] || DAYS[d] || DAYS[0])
            }
            apiSuccess = true
          } catch (apiError: any) {
            console.error('Erreur API lors de la création:', apiError)
            console.error('Données envoyées:', programData)
            console.error('Réponse erreur complète:', apiError.response?.data)
            // Afficher les détails de validation si disponibles
            const errorMessage = apiError.response?.data?.error || 'Erreur lors de la création du programme'
            const errorDetails = apiError.response?.data?.details
            if (errorDetails && Array.isArray(errorDetails)) {
              const detailsText = errorDetails.map((d: any) => {
                const field = d.field || d.path || 'champ'
                const msg = d.message || d.msg || 'erreur de validation'
                return `${field}: ${msg}`
              }).join('\n')
              toast.error(`${errorMessage}\n${detailsText}`, {
                duration: 6000,
              })
              console.error('Détails de validation:', errorDetails)
            } else {
              // Afficher le message d'erreur complet si disponible
              const fullError = apiError.response?.data?.message || apiError.message || errorMessage
              toast.error(fullError)
            }
            // Ne pas continuer si l'API échoue - les modifications ne seront pas persistées
            throw apiError
          }
        }
      } else {
        // Si pas de grille active ou pas de token, on ne peut pas sauvegarder dans PostgreSQL
        console.warn('⚠️ Pas de grille active ou pas de token - sauvegarde locale uniquement')
        toast.warning('⚠️ Sauvegarde locale uniquement - les modifications ne seront pas persistées après rechargement')
      }

      // Sauvegarder la couleur de la catégorie si elle existe
      if (p.category) {
        // Chercher dans toutes les catégories (religieuses, généralistes et personnalisées)
        const categoryDef = DEFAULT_CATEGORIES.find(c => c.name === p.category)
        
        // Si c'est une catégorie par défaut, sauvegarder sa couleur
        // Sinon, vérifier si elle existe déjà dans categoryStyles (catégorie personnalisée)
        if (categoryDef) {
          const newCategoryStyles = {
            ...categoryStyles,
            [p.category]: categoryDef.color
          }
          setCategoryStyles(newCategoryStyles)
          saveCategories(newCategoryStyles)
          // Déclencher l'événement pour mettre à jour les autres composants
          window.dispatchEvent(new CustomEvent('grille:categories-updated'))
        } else if (categoryStyles[p.category]) {
          // Catégorie personnalisée déjà sauvegardée, pas besoin de la sauvegarder à nouveau
        }
      }

      // Nettoyer le programme pour supprimer les valeurs undefined avant sauvegarde
      // S'assurer que les jours sont bien des noms de jours (pas des indices numériques)
      let programDays = p.days || []
      if (programDays.length > 0 && typeof programDays[0] === 'number') {
        // Convertir les indices numériques en noms de jours
        const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
        programDays = programDays.map((d: number) => dayNames[d] || DAYS[d] || DAYS[0])
      }
      
      const cleanedProgram: Program = {
        id: p.id,
        title: p.title || '',
        start: p.start || '00:00',
        end: p.end || '00:00',
        duration: p.duration || 60,
        days: programDays,
        ...(p.category && { category: p.category }),
        ...(p.categoryId && { categoryId: p.categoryId }),
        ...(p.typeDiffusion && { typeDiffusion: p.typeDiffusion }),
        ...(p.type && { type: p.type }),
        ...(p.description && { description: p.description }),
        ...(p.opStatus && { opStatus: p.opStatus }),
        ...(p.color && { color: p.color }),
        ...(p.adsRequired !== undefined && { adsRequired: p.adsRequired }),
        ...(p.gridId && { gridId: p.gridId }),
      }

      // Mettre à jour l'état local avec les données mises à jour
      let updatedPrograms: Program[]
      setPrograms((prev) => {
        const next = [...prev]
        const i = next.findIndex((x) => x.id === cleanedProgram.id)
        if (i >= 0) {
          next[i] = cleanedProgram
          console.log(`✅ Programme mis à jour dans l'état local (index ${i}):`, cleanedProgram.title)
        } else {
          next.push(cleanedProgram)
          console.log(`✅ Programme ajouté dans l'état local (total: ${next.length}):`, cleanedProgram.title)
        }
        savePrograms(next)
        updatedPrograms = next // Stocker pour utilisation immédiate
        return next
      })

      // Synchroniser Firebase APRÈS succès backend (best effort)
      // Utiliser les programmes mis à jour, pas l'ancien état
      if (apiSuccess) {
        syncToFirebaseBestEffort(updatedPrograms || [cleanedProgram]).catch(() => {
          // Ignorer les erreurs Firebase - non bloquant
        })
        
        // Ne PAS recharger immédiatement - l'état local est déjà à jour avec le nouveau programme
        // Le rechargement automatique toutes les 30 secondes s'en chargera
        // Cela évite d'écraser le nouveau programme avec des données potentiellement obsolètes
        console.log('✅ Programme sauvegardé - État local mis à jour, pas de rechargement immédiat')
        
        // Optionnel : recharger après un délai plus long (5 secondes) pour vérifier la synchronisation
        // mais seulement si l'utilisateur n'a pas fait d'autres modifications
        if (currentGridId) {
          setTimeout(() => {
            console.log('🔄 Vérification de synchronisation (délai 5s)')
            loadProgramsV3(currentGridId, false)
          }, 5000)
        }
      }
      
      toast.success(apiSuccess ? "✅ Programme sauvegardé dans PostgreSQL !" : "⚠️ Sauvegarde locale uniquement")
      setShowForm(false)
      setEditing(null)
    } catch (error: any) {
      console.error('Erreur lors de la sauvegarde du programme:', error)
      toast.error(error.response?.data?.error || 'Erreur lors de la sauvegarde du programme')
    }
  }

  const remove = async (id: string) => {
    try {
      // Trouver le programme à supprimer - s'assurer qu'il existe
      const programToDelete = programs.find((p) => p.id === id)
      if (!programToDelete) {
        console.warn(`Programme avec l'ID ${id} non trouvé`)
        return
      }

      // Vérifier qu'il n'y a qu'un seul programme avec cet ID
      const programsWithSameId = programs.filter((p) => p.id === id)
      if (programsWithSameId.length > 1) {
        console.warn(`Attention: ${programsWithSameId.length} programmes avec le même ID ${id}`)
      }

      // 1. Supprimer via l'API V3 (PostgreSQL) d'abord
      let apiSuccess = false
      if (currentGridId) {
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const apiBase = getApiBaseURL()
            await axios.delete(`${apiBase}/v3/programs/${id}`, {
              headers: { Authorization: `Bearer ${token}` }
            })
            apiSuccess = true
          } catch (apiError: any) {
            // Si l'API échoue, ne pas continuer
            console.error('Erreur API lors de la suppression:', apiError)
            toast.error(apiError.response?.data?.error || 'Erreur lors de la suppression')
            return // Ne pas continuer si l'API échoue
          }
        }
      } else {
        // Si pas de grille active, on peut supprimer localement
        apiSuccess = true
      }
      
      // 2. Supprimer tous les programmes avec cet ID (normalement il ne devrait y en avoir qu'un)
      const next = programs.filter((x) => x.id !== id)
      
      // Vérifier que la suppression a bien fonctionné
      if (next.length === programs.length) {
        console.warn(`Aucun programme supprimé. ID recherché: ${id}`)
        toast.error("Erreur: le programme n'a pas pu être supprimé")
        return
      }
      
      // 3. Mettre à jour l'état local
      setPrograms(next)
      savePrograms(next)

      // 4. Synchroniser Firebase APRÈS succès backend (best effort)
      if (apiSuccess) {
        syncToFirebaseBestEffort(next).catch(() => {
          // Ignorer les erreurs Firebase - non bloquant
        })
        
        // Recharger les programmes depuis le backend pour avoir les données à jour
        if (currentGridId) {
          setTimeout(() => {
            loadProgramsV3(currentGridId, false)
          }, 500)
        }
      }
      
      // Stocker le programme supprimé pour undo
      const deletedProgram = {
        program: programToDelete,
        timestamp: Date.now()
      }
      setDeletedPrograms((prev) => [...prev, deletedProgram])
      
      // Afficher un toast avec option d'annulation
      toast(
        (t) => (
          <div className="flex items-center justify-between gap-4 w-full">
            <div className="flex items-center gap-2 flex-1">
              <span className="text-lg">🗑️</span>
              <span className="text-sm font-medium text-[var(--card-text)]">Programme supprimé</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                e.preventDefault()
                restoreProgram(deletedProgram.program)
                toast.dismiss(t.id)
              }}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black rounded-lg font-bold text-sm whitespace-nowrap shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              Annuler
            </button>
          </div>
        ),
        { 
          duration: 10000, // 10 secondes pour avoir le temps de cliquer
          id: `delete-${programToDelete.id}`, // ID unique pour éviter les doublons
          style: {
            minWidth: '320px',
            maxWidth: '400px',
          }
        }
      )
      
      // Nettoyer les programmes supprimés après 30 secondes
      setTimeout(() => {
        setDeletedPrograms((prev) => prev.filter((d) => d.timestamp !== deletedProgram.timestamp))
      }, 30000)
    } catch (error: any) {
      console.error('Erreur suppression programme:', error)
      toast.error(error.response?.data?.error || 'Erreur lors de la suppression')
    }
  }

  const restoreProgram = async (program: Program) => {
    try {
      // 1. Restaurer via l'API V3 (PostgreSQL) d'abord
      let apiSuccess = false
      if (currentGridId) {
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const apiBase = getApiBaseURL()
            await axios.post(`${apiBase}/v3/grids/${currentGridId}/programs`, {
              ...program,
              gridId: currentGridId
            }, {
              headers: { Authorization: `Bearer ${token}` }
            })
            apiSuccess = true
          } catch (apiError: any) {
            // Si l'erreur est 404, on peut restaurer localement
            if (apiError.response?.status === 404) {
              apiSuccess = true // Permettre la restauration locale
            } else {
              console.error('Erreur API lors de la restauration:', apiError)
              toast.error(apiError.response?.data?.error || 'Erreur lors de la restauration')
              return // Ne pas continuer si l'API échoue (sauf 404)
            }
          }
        }
      } else {
        // Si pas de grille active, on peut restaurer localement
        apiSuccess = true
      }
      
      // 2. Mettre à jour l'état local
      setPrograms((prev) => {
        // Vérifier que le programme n'existe pas déjà
        const exists = prev.find((p) => p.id === program.id)
        if (exists) {
          toast.error("Le programme existe déjà")
          return prev
        }
        const next = [...prev, program]
        savePrograms(next)
        return next
      })

      // 3. Synchroniser Firebase APRÈS succès backend (best effort)
      if (apiSuccess) {
        const next = [...programs]
        const exists = next.find((p) => p.id === program.id)
        if (!exists) {
          next.push(program)
          syncToFirebaseBestEffort(next).catch(() => {
            // Ignorer les erreurs Firebase - non bloquant
          })
        }
      }
      
      toast.success("✅ Programme restauré")
    } catch (error: any) {
      console.error('Erreur restauration programme:', error)
      toast.error(error.response?.data?.error || 'Erreur lors de la restauration')
    }
  }

  const handleMoveProgram = async (programId: string, newDay: string, newStart?: string) => {
    try {
      const program = programs.find((p) => p.id === programId)
      if (!program) return

      const updatedProgram: Program = {
        ...program,
        days: [newDay],
        start: newStart || program.start,
      }

      // 1. Mettre à jour via l'API V3 (PostgreSQL) d'abord
      let apiSuccess = false
      if (currentGridId) {
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const apiBase = getApiBaseURL()
            await axios.put(`${apiBase}/v3/programs/${programId}`, updatedProgram, {
              headers: { Authorization: `Bearer ${token}` }
            })
            apiSuccess = true
          } catch (apiError: any) {
            console.error('Erreur API lors du déplacement:', apiError)
            toast.error(apiError.response?.data?.error || 'Erreur lors du déplacement')
            return // Ne pas continuer si l'API échoue
          }
        }
      } else {
        // Si pas de grille active, on peut déplacer localement
        apiSuccess = true
      }

      // 2. Mettre à jour l'état local
      setPrograms((prev) => {
        const next = prev.map((p) => (p.id === programId ? updatedProgram : p))
        savePrograms(next)
        return next
      })

      // 3. Synchroniser Firebase APRÈS succès backend (best effort)
      if (apiSuccess) {
        const next = programs.map((p) => (p.id === programId ? updatedProgram : p))
        syncToFirebaseBestEffort(next).catch(() => {
          // Ignorer les erreurs Firebase - non bloquant
        })
      }

      toast.success(`✅ Programme déplacé vers ${newDay}${newStart ? ` à ${newStart}` : ''}`)
    } catch (error: any) {
      console.error('Erreur déplacement programme:', error)
      toast.error(error.response?.data?.error || 'Erreur lors du déplacement')
    }
  }

  const handleStatusChange = async (programId: string, newStatus: Program['opStatus']) => {
    setPrograms((prev) =>
      prev.map((p) => (p.id === programId ? { ...p, opStatus: newStatus } : p))
    )
    toast.success(`Statut mis à jour : ${newStatus}`)
  }

  const handleThemeToggle = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"))
  }

  const handleExportPDF = () => {
    // Déterminer le mode d'export basé sur le mode UI
    const exportMode = uiMode === 'REGIE' ? 'REGIE' : uiMode === 'DIRECTION' ? 'DIRECTION' : 'STANDARD'
    exportWeekToPdf(programs, exportMode)
    toast.success(`📄 Export PDF hebdomadaire (${exportMode}) en cours...`)
  }

  const handleExportDayPDF = async () => {
    try {
      if (!selectedDay) {
        toast.error('❌ Aucun jour sélectionné')
        return
      }
      if (!programs || programs.length === 0) {
        toast.error('❌ Aucun programme disponible pour l\'export')
        return
      }
      // Déterminer le mode d'export basé sur le mode UI
      const exportMode = uiMode === 'REGIE' ? 'REGIE' : uiMode === 'DIRECTION' ? 'DIRECTION' : 'STANDARD'
      console.log(`Export PDF journalier - Jour: ${selectedDay}, Mode: ${exportMode}, Programmes: ${programs.length}`)
      await exportDayToPdf(programs, selectedDay, exportMode)
      toast.success(`📄 Export PDF du ${selectedDay} (${exportMode}) généré avec succès`)
    } catch (error) {
      console.error('Erreur export PDF journalier:', error)
      toast.error(`❌ Erreur lors de l'export PDF du ${selectedDay}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`)
    }
  }

  /**
   * Gère la sauvegarde manuelle dans le cloud
   * Affiche des messages clairs selon le résultat
   */
  const handleSaveCloud = async () => {
    try {
      console.log(`🔄 Synchronisation manuelle de ${programs.length} programme(s) vers Firebase...`)
      const result = await saveProgramsToCloud(programs) as CloudSyncResult
      
      if (result?.success) {
        console.log(`✅ ${result.count || programs.length} programme(s) synchronisé(s) vers Firebase`)
        toast.success(`☁️ ${result.count || programs.length} programme(s) synchronisé(s) dans Firebase`)
      } else {
        const reason = result?.reason || 'UNKNOWN'
        console.log(`⚠️ Synchronisation Firebase échouée: ${reason}`)
        
        // Messages utilisateur explicites selon le type d'erreur
        switch (reason) {
          case 'NOT_AUTHENTICATED':
            toast.error("🔐 Veuillez vous connecter pour sauvegarder dans le cloud")
            break
          case 'FIREBASE_DISABLED':
            toast.error("⚠️ Firebase n'est pas configuré - synchronisation désactivée")
            break
          case 'FIRESTORE_RULES':
            toast.error("❌ Erreur de permissions Firestore - contactez l'administrateur")
            break
          case 'NETWORK_ERROR':
            toast.error("❌ Erreur réseau - vérifiez votre connexion")
            break
          default:
            toast.error(`❌ Erreur de sauvegarde: ${reason}`)
        }
      }
    } catch (error) {
      // Protection ultime - ne jamais casser l'UI
      console.error('[Firebase] ❌ Erreur inattendue handleSaveCloud:', error)
      toast.error("❌ Erreur lors de la sauvegarde dans le cloud")
    }
  }

  const handleSync = () => {
    toast("📡 Synchronisation automatique activée")
  }

  const handleLogout = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    
    console.log('🔴 handleLogout appelé')
    
    // Afficher le toast rapidement
    toast.success("👋 Déconnexion réussie")
    
    // Exécuter la déconnexion immédiatement (sans async/await)
    console.log('🔴 Appel de logoutUser...')
    try {
      logoutUser()
      console.log('✅ logoutUser appelé avec succès')
    } catch (error) {
      console.error('❌ Erreur lors de l\'appel à logoutUser:', error)
      // Forcer la déconnexion même en cas d'erreur
      localStorage.removeItem('localUser')
      localStorage.removeItem('token')
      const basePath = import.meta.env.BASE_URL || '/'
      window.location.href = basePath === '/' ? '/' : basePath
    }
  }

  const handleExportCSV = () => {
    exportToCSV(programs)
    toast.success("📊 Export CSV téléchargé")
  }

  const handleExportJSON = () => {
    exportToJSON(programs)
    toast.success("📄 Export JSON téléchargé")
  }

  const handleExportEPG = async () => {
    if (!currentGridId) {
      toast.error("❌ Veuillez d'abord sélectionner une grille")
      return
    }

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        toast.error("❌ Authentification requise")
        return
      }

      const apiBase = getApiBaseURL()
      const response = await axios.get(`${apiBase}/v3/grids/${currentGridId}/epg/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      })

      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      
      // Extraire le nom de fichier depuis les headers ou utiliser un nom par défaut
      const contentDisposition = response.headers['content-disposition']
      let filename = `epg-${currentGridId}-${new Date().toISOString().split('T')[0]}.json`
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      toast.success("📺 EPG (vMix) téléchargé")
    } catch (error: any) {
      console.error('Erreur export EPG:', error)
      toast.error(`❌ Erreur export EPG: ${error.response?.data?.error || error.message}`)
    }
  }

  const handleImportJSON = async () => {
    // Vérifier qu'une grille est sélectionnée
    if (!currentGridId) {
      toast.error("❌ Veuillez d'abord sélectionner une grille")
      return
    }

    // Créer un input file caché
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.style.display = 'none'
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      try {
        const importedPrograms = await importFromJSON(file)
        
        if (importedPrograms.length === 0) {
          toast.error("❌ Aucun programme trouvé dans le fichier")
          return
        }

        const token = localStorage.getItem('token')
        if (!token) {
          toast.error("❌ Vous devez être connecté pour importer des programmes")
          return
        }

        const apiBase = getApiBaseURL()
        const savedPrograms: Program[] = []
        let successCount = 0
        let errorCount = 0

        // Fonction helper pour convertir les jours
        const convertDaysToIndices = (days: string[]): number[] => {
          const dayMap: Record<string, number> = {
            'Dimanche': 0, 'Lundi': 1, 'Mardi': 2, 'Mercredi': 3,
            'Jeudi': 4, 'Vendredi': 5, 'Samedi': 6,
            'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3,
            'Thursday': 4, 'Friday': 5, 'Saturday': 6
          }
          const indices = days
            .map(day => {
              // Si c'est déjà un nombre, le retourner
              if (typeof day === 'number') return day
              // Sinon, chercher dans le map
              return dayMap[day] ?? null
            })
            .filter((idx): idx is number => idx !== null && idx >= 0 && idx <= 6)
          // Supprimer les doublons
          return [...new Set(indices)]
        }

        // Fonction helper pour normaliser le format d'heure (HH:mm)
        const normalizeTime = (time: string): string | null => {
          if (!time) return null
          // Si c'est déjà au format HH:mm, le retourner
          if (/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
            return time
          }
          // Si c'est au format HH:mm:ss, enlever les secondes
          if (/^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/.test(time)) {
            return time.substring(0, 5)
          }
          // Si c'est un nombre (minutes depuis minuit), convertir
          const minutes = parseInt(time, 10)
          if (!isNaN(minutes) && minutes >= 0 && minutes < 1440) {
            const hours = Math.floor(minutes / 60)
            const mins = minutes % 60
            return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
          }
          return null
        }

        // Fonction helper pour normaliser la catégorie
        const normalizeCategoryId = (category: string): string => {
          return category
            .toLowerCase()
            .replace(/ & /g, '-')
            .replace(/ /g, '-')
            .replace(/é/g, 'e')
            .replace(/è/g, 'e')
            .replace(/[^a-z0-9-]/g, '')
        }

        // Fonction helper pour mapper le type
        const mapType = (typeDiffusion: string | undefined): string => {
          if (!typeDiffusion) return 'PAD'
          const upper = typeDiffusion.toUpperCase()
          if (upper === 'LIVE' || upper === 'DIRECT') return 'LIVE'
          if (upper === 'REPLAY' || upper === 'REDIF' || upper === 'REDIFFUSION') return 'REPLAY'
          if (upper === 'ADS' || upper === 'PUBLICITE' || upper === 'PUB') return 'ADS'
          if (upper === 'SPECIAL' || upper === 'SPÉCIAL') return 'SPECIAL'
          if (upper === 'PLATEAU COMMERCIAL' || upper === 'PLATEAU-COMMERCIAL') return 'ADS' // Plateau commercial = ADS
          return 'PAD'
        }

        // Sauvegarder chaque programme via l'API avec délai pour éviter le rate limiting
        for (let i = 0; i < importedPrograms.length; i++) {
          const program = importedPrograms[i] as Program
          
          // Ajouter un délai entre les requêtes pour éviter le rate limiting (429)
          if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 100)) // 100ms entre chaque requête
          }
          
          try {
            // Validation des données requises
            if (!program.title || !program.start || !program.end) {
              console.warn(`Programme "${program.title || 'Sans titre'}" ignoré: données incomplètes (titre, start ou end manquant)`)
              errorCount++
              continue
            }
            
            // Normaliser les heures au format HH:mm
            const startTime = normalizeTime(program.start)
            const endTime = normalizeTime(program.end)
            
            if (!startTime || !endTime) {
              console.warn(`Programme "${program.title}" ignoré: format d'heure invalide (start: ${program.start}, end: ${program.end})`)
              errorCount++
              continue
            }
            
            // Vérifier que endTime > startTime
            if (endTime <= startTime) {
              console.warn(`Programme "${program.title}" ignoré: endTime (${endTime}) doit être après startTime (${startTime})`)
              errorCount++
              continue
            }
            
            // Convertir les jours
            const dayIndices = convertDaysToIndices(program.days || [])
            if (dayIndices.length === 0) {
              console.warn(`Programme "${program.title}" ignoré: aucun jour valide`)
              errorCount++
              continue
            }
            
            // Calculer la durée en minutes
            const startParts = startTime.split(':').map(Number)
            const endParts = endTime.split(':').map(Number)
            const startMinutes = startParts[0] * 60 + startParts[1]
            const endMinutes = endParts[0] * 60 + endParts[1]
            const calculatedDuration = endMinutes - startMinutes
            
            if (calculatedDuration <= 0) {
              console.warn(`Programme "${program.title}" ignoré: durée calculée invalide (${calculatedDuration} minutes)`)
              errorCount++
              continue
            }
            
            const programData: any = {
              title: program.title.trim(),
              category: program.category || 'Divers',
              categoryId: normalizeCategoryId(program.category || 'Divers'),
              type: mapType(program.typeDiffusion),
              startTime: startTime,
              endTime: endTime,
              durationMin: calculatedDuration, // Utiliser la durée calculée
              description: (program.description || '').trim(),
              days: dayIndices,
            }

            const response = await axios.post(`${apiBase}/v3/grids/${currentGridId}/programs`, programData, {
              headers: { Authorization: `Bearer ${token}` }
            })

            // Convertir la réponse en format Program
            const savedProgram: Program = {
              id: response.data.id,
              title: response.data.title || program.title,
              category: program.category,
              typeDiffusion: response.data.type || program.typeDiffusion,
              start: response.data.startTime || program.start,
              end: response.data.endTime || program.end,
              duration: response.data.durationMin || program.duration,
              description: response.data.description || program.description || '',
              days: Array.isArray(response.data.days) 
                ? response.data.days.map((d: number) => {
                    const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
                    return dayNames[d] || DAYS[d] || DAYS[0]
                  })
                : program.days || [],
              opStatus: response.data.opStatus || program.opStatus,
              gridId: currentGridId,
            }

            savedPrograms.push(savedProgram)
            successCount++
          } catch (error: any) {
            console.error(`Erreur lors de la sauvegarde du programme "${program.title}":`, error)
            errorCount++
          }
        }

        if (savedPrograms.length > 0) {
          // Ajouter les programmes sauvegardés à l'état local
          setPrograms((prev) => [...prev, ...savedPrograms])
          
          // Sauvegarder aussi localement
          const allPrograms = [...programs, ...savedPrograms]
          savePrograms(allPrograms)

          // Synchroniser Firebase APRÈS succès backend (best effort)
          // Tous les programmes ont été sauvegardés via l'API, on peut maintenant sync Firebase
          syncToFirebaseBestEffort(allPrograms).catch(() => {
            // Ignorer les erreurs Firebase - non bloquant
          })

          if (errorCount > 0) {
            toast.success(`✅ ${successCount} programme(s) importé(s) avec succès, ${errorCount} erreur(s)`)
          } else {
            toast.success(`✅ ${successCount} programme(s) importé(s) et sauvegardé(s) avec succès`)
          }
        } else {
          toast.error(`❌ Aucun programme n'a pu être sauvegardé (${errorCount} erreur(s))`)
        }
      } catch (error: any) {
        console.error('Erreur import JSON:', error)
        toast.error(`❌ Erreur lors de l'import: ${error.message || 'Fichier invalide'}`)
      } finally {
        document.body.removeChild(input)
      }
    }

    document.body.appendChild(input)
    input.click()
  }

  const handleCreateGrid = async () => {
    if (!newGridData.name || !newGridData.startDate || !newGridData.endDate) {
      toast.error("❌ Veuillez remplir tous les champs")
      return
    }

    try {
      const apiBase = getApiBaseURL()
      const token = localStorage.getItem('token')
      
      const response = await axios.post(
        `${apiBase}/v3/grids`,
        {
          name: newGridData.name,
          type: newGridData.type.toUpperCase(),
          startDate: new Date(newGridData.startDate).toISOString(),
          endDate: new Date(newGridData.endDate).toISOString(),
          status: 'DRAFT',
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      toast.success(`✅ Grille "${newGridData.name}" créée avec succès`)
      setShowCreateGridModal(false)
      setNewGridData({
        name: '',
        type: 'weekly',
        startDate: '',
        endDate: '',
      })
      
      // Recharger les grilles en changeant de vue
      setViewMode("grids")
      setTimeout(() => {
        window.location.reload()
      }, 500)
    } catch (error: any) {
      console.error('Erreur création grille:', error)
      toast.error(`❌ Erreur: ${error.response?.data?.message || error.message || 'Impossible de créer la grille'}`)
    }
  }

  // Raccourcis clavier
  useKeyboardShortcuts({
    onAdd: () => {
      setEditing(null)
      setShowForm(true)
    },
    onSearch: () => {
      const searchInput = document.querySelector('input[type="text"][placeholder*="Rechercher"]') as HTMLInputElement
      searchInput?.focus()
    },
    onExport: handleExportPDF,
    onSave: handleSaveCloud,
    onToggleTheme: handleThemeToggle,
    onToggleView: () => {
      setViewMode((prev) => {
        if (prev === "grids") return "week"
        if (prev === "week") return "day"
        if (prev === "day") return "dashboard"
        return "grids"
      })
    },
    onClose: () => {
      if (showForm) {
        setShowForm(false)
        setEditing(null)
      }
    },
  })

  // Raccourci ? pour l'aide
  useEffect(() => {
    const handleHelp = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        const target = e.target as HTMLElement
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          setShowShortcutsHelp(true)
        }
      }
    }
    window.addEventListener('keydown', handleHelp)
    return () => window.removeEventListener('keydown', handleHelp)
  }, [])

  // ------------------------- UI -------------------------

  if (booting || authLoading)
    return (
      <div className="h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <Loading size="lg" text="Chargement de l'application..." />
      </div>
    )

  if (!user) return <Login />

  // Mode Régie ON AIR - Vue dédiée en lecture seule
  if (uiMode === 'REGIE') {
    return (
      <RegieOnAirView 
        programs={programs} 
        currentDay={selectedDay || undefined}
      />
    )
  }

  // Mobile/Tablette : Utiliser le wrapper dédié
  if (device.isMobile || (device.isTablet && device.orientation === 'portrait')) {
    return (
      <MobileAppWrapper
        programs={programs}
        currentDay={selectedDay || DAYS[0]}
        currentGridId={currentGridId || undefined}
        onProgramTap={(program) => {
          setEditing(program)
          setShowForm(true)
        }}
        alerts={[]} // TODO: Intégrer les alertes réelles
      />
    )
  }

  return (
    <div className="min-h-screen transition-colors duration-300" style={{ background: 'var(--bg)' }}>
      <Header
        user={user}
        theme={theme}
        onThemeToggle={handleThemeToggle}
        onAddProgram={() => {
          setEditing(null)
          setShowForm(true)
        }}
        onExportPDF={handleExportPDF}
        onExportDayPDF={handleExportDayPDF}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onExportEPG={handleExportEPG}
        onImportJSON={handleImportJSON}
        selectedDay={selectedDay}
        viewMode={viewMode}
        onSaveCloud={handleSaveCloud}
        onSync={handleSync}
        onLogout={handleLogout}
        programsCount={programs.length}
      />

      {/* Navigation V3 */}
      <div className="border-b-2 border-[var(--border)] bg-[var(--card-bg-solid)]/95 backdrop-blur-md sticky top-16 z-40 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto py-3 sm:py-4 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600">
            {/* Bouton d'ajout rapide - visible partout */}
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditing(null)
                setShowForm(true)
              }}
              leftIcon={<Plus className="w-4 h-4 sm:w-5 sm:h-5" />}
              className="whitespace-nowrap font-bold text-sm sm:text-base px-4 py-2 shadow-lg hover:shadow-xl hover:scale-105 transition-all mr-2"
            >
              <span className="hidden sm:inline">➕ Nouveau</span>
              <span className="sm:hidden">➕</span>
            </Button>

            <div className="h-6 w-px bg-[var(--border)] mx-1" />

            <Button
              variant={viewMode === "grids" ? "primary" : "ghost"}
              size="md"
              onClick={() => setViewMode("grids")}
              leftIcon={<Grid3x3 className="w-4 h-4 sm:w-5 sm:h-5" />}
              className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
            >
              <span className="hidden sm:inline">Grilles</span>
              <span className="sm:hidden">Grilles</span>
            </Button>
            {currentGridId && (
              <>
                <Button
                  variant={viewMode === "week" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setViewMode("week")}
                  leftIcon={<LayoutDashboard className="w-4 h-4 sm:w-5 sm:h-5" />}
                  className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                >
                  <span className="hidden sm:inline">Semaine</span>
                  <span className="sm:hidden">Sem.</span>
                </Button>
                {viewMode === "week" && (
                  <Button
                    onClick={() => setShowRamadanTemplateSelector(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                    leftIcon={<Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
                    title="Templates"
                  >
                    <span className="hidden sm:inline">🌙 Templates</span>
                    <span className="sm:hidden">🌙</span>
                  </Button>
                )}
                <Button
                  variant={viewMode === "day" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setViewMode("day")}
                  className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                >
                  Jour
                </Button>
                <Button
                  variant={viewMode === "coordination" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setViewMode("coordination")}
                  leftIcon={<MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />}
                  className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                >
                  <span className="hidden sm:inline">Coordination</span>
                  <span className="sm:hidden">Coord.</span>
                </Button>
                {(userRole === "ADMIN" || userRole === "PRODUCTION") && (
                  <Button
                    variant={viewMode === "shiftlog" ? "primary" : "ghost"}
                    size="md"
                    onClick={() => setViewMode("shiftlog")}
                    leftIcon={<FileText className="w-4 h-4 sm:w-5 sm:h-5" />}
                    className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                  >
                    <span className="hidden sm:inline">Journal</span>
                    <span className="sm:hidden">Journal</span>
                  </Button>
                )}
                <Button
                  variant={viewMode === "report" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setViewMode("report")}
                  leftIcon={<FileText className="w-4 h-4 sm:w-5 sm:h-5" />}
                  className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                >
                  <span className="hidden sm:inline">Rapport</span>
                  <span className="sm:hidden">Rapport</span>
                </Button>
                {(userRole === "ADMIN" || userRole === "DIRECTION") && (
                  <Button
                    variant={viewMode === "audit" ? "primary" : "ghost"}
                    size="md"
                    onClick={() => setViewMode("audit")}
                    leftIcon={<History className="w-4 h-4 sm:w-5 sm:h-5" />}
                    className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                  >
                    <span className="hidden sm:inline">Historique</span>
                    <span className="sm:hidden">Hist.</span>
                  </Button>
                )}
                {userRole === "ADMIN" && (
                  <Button
                    variant={viewMode === "settings" ? "primary" : "ghost"}
                    size="md"
                    onClick={() => setViewMode("settings")}
                    leftIcon={<Settings className="w-4 h-4 sm:w-5 sm:h-5" />}
                    className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
                  >
                    <span className="hidden sm:inline">Paramètres</span>
                    <span className="sm:hidden">⚙️</span>
                  </Button>
                )}
              </>
            )}
            <Button
              variant={viewMode === "dashboard" ? "primary" : "ghost"}
              size="md"
              onClick={() => setViewMode("dashboard")}
              leftIcon={<LayoutDashboard className="w-4 h-4 sm:w-5 sm:h-5" />}
              className="whitespace-nowrap font-semibold text-sm sm:text-base px-4 py-2"
            >
              <span className="hidden sm:inline">Statistiques</span>
              <span className="sm:hidden">Stats</span>
            </Button>
          </div>
        </div>
      </div>

      {viewMode !== "grids" && viewMode !== "coordination" && viewMode !== "shiftlog" && viewMode !== "report" && viewMode !== "settings" && (
        <LegendBar
          filters={filters}
          onFiltersChange={handleFiltersChange}
          categories={legendCategories}
          viewMode={viewMode === "week" ? "week" : viewMode === "day" ? "day" : "dashboard"}
          onViewModeChange={(mode) => {
            if (mode === "week") setViewMode("week")
            else if (mode === "day") setViewMode("day")
            else if (mode === "dashboard") setViewMode("dashboard")
          }}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />
      )}

      <main className={cn(
        "py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8 animate-fade-in",
        viewMode === "week" ? "w-full px-0" : viewMode === "day" ? "container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col h-[calc(100vh-200px)]" : "container mx-auto px-4 sm:px-6 lg:px-8"
      )}>
        {viewMode === "grids" ? (
          <GridSelector
            onSelectGrid={(gridId) => {
              setCurrentGridId(gridId)
              setViewMode("week")
              loadProgramsV3(gridId, true)
              toast.success("Grille chargée en vue semaine")
            }}
            onCreateGrid={() => setShowCreateGridModal(true)}
          />
        ) : viewMode === "week" ? (
          <div className="animate-scale-in">
            {showRamadanTemplateSelector && currentGridId && (
              <RamadanTemplateSelector
                gridId={currentGridId}
                onTemplateApplied={() => {
                  setShowRamadanTemplateSelector(false)
                  loadProgramsV3(currentGridId, true)
                }}
                onClose={() => setShowRamadanTemplateSelector(false)}
              />
            )}
            <WeekAgendaModern
              programs={programs}
              weekDays={DAYS}
              startHour={START_HOUR}
              endHour={END_HOUR}
              visibleIds={visibleIds}
              conflicts={{ ids: conflicts.ids }}
              categoryStyles={categoryStyles}
              onStatusChange={handleStatusChange}
              userRole={userRole}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onEdit={(program) => {
                // S'assurer que le programme a toutes les propriétés requises
                const fullProgram: Program = {
                  ...program,
                  end: program.end || program.start, // Fallback si end est undefined
                  duration: program.duration || 0, // Fallback si duration est undefined
                }
                setEditing(fullProgram)
                setShowForm(true)
              }}
              onDelete={remove}
              onMoveProgram={handleMoveProgram}
            />
          </div>
        ) : viewMode === "day" ? (
          <div className="animate-scale-in flex flex-col h-full min-h-0">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 flex-shrink-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                  Grille du {selectedDay}
                </h2>
                
                {/* Sélecteur de jour */}
                <div className="flex items-center gap-2 bg-[var(--slate-100)] dark:bg-[var(--slate-800)] rounded-lg p-1 border border-[var(--card-border)]">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const currentIndex = DAYS.indexOf(selectedDay)
                      const prevIndex = currentIndex > 0 ? currentIndex - 1 : DAYS.length - 1
                      setSelectedDay(DAYS[prevIndex])
                    }}
                    className="h-8 w-8 p-0"
                    leftIcon={<ChevronLeft className="w-4 h-4" />}
                  />
                  
                  <select
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="px-3 py-1.5 text-sm font-semibold bg-[var(--card-bg-solid)] border border-[var(--card-border)] rounded-md text-[var(--card-text)] focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 cursor-pointer"
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const currentIndex = DAYS.indexOf(selectedDay)
                      const nextIndex = currentIndex < DAYS.length - 1 ? currentIndex + 1 : 0
                      setSelectedDay(DAYS[nextIndex])
                    }}
                    className="h-8 w-8 p-0"
                    leftIcon={<ChevronRight className="w-4 h-4" />}
                  />
                </div>
              </div>
              
              <Button
                variant="primary"
                size="md"
                onClick={handleExportDayPDF}
                leftIcon={<FileText className="w-4 h-4" />}
                className="font-semibold flex-shrink-0"
              >
                <span className="hidden sm:inline">Exporter PDF {selectedDay}</span>
                <span className="sm:hidden">PDF {selectedDay}</span>
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 pr-2">
              <div className="space-y-4 pb-4">
                <DayView
                  day={selectedDay}
                  programs={programs}
                  onEdit={(p: any) => {
                    setEditing(p as Program)
                    setShowForm(true)
                  }}
                  onDelete={(id: string) => remove(id)}
                  onDuplicate={(id: string) => duplicateProgram(id)}
                  visibleIds={visibleIds}
                  freeInfo={freeInfo[selectedDay]}
                  conflicts={conflicts.byDay?.[selectedDay]}
                  categoryStyles={categoryStyles}
                />
              </div>
            </div>
          </div>
        ) : viewMode === "dashboard" ? (
          <div className="animate-scale-in">
            <Dashboard
              programs={programs}
              conflicts={conflicts}
              freeInfo={freeInfo}
            />
          </div>
        ) : viewMode === "coordination" && currentGridId ? (
          <CoordinationHub gridId={currentGridId} userRole={userRole} />
        ) : viewMode === "shiftlog" && currentGridId ? (
          <div>
            <div className="flex justify-end mb-4">
              <Button variant="primary" onClick={() => setShowShiftLog(true)}>
                Nouveau Journal de Bord
              </Button>
            </div>
            <ShiftLogForm
              gridId={currentGridId}
              isOpen={showShiftLog}
              onClose={() => setShowShiftLog(false)}
              onSave={(log) => {
                toast.success("Journal de bord enregistré")
                setShowShiftLog(false)
              }}
            />
          </div>
        ) : viewMode === "report" && currentGridId ? (
          <BroadcastReportView gridId={currentGridId} />
        ) : viewMode === "settings" ? (
          <SettingsTelegram />
        ) : viewMode === "audit" && currentGridId ? (
          <AuditHistoryView 
            currentGridId={currentGridId}
            programs={programs.map(p => ({ id: p.id, title: p.title }))}
          />
        ) : null}
      </main>

      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false)
          setEditing(null)
        }}
        title={editing ? "✏️ Modifier un programme" : "➕ Nouveau programme"}
        size="lg"
      >
        <ProgramFormModern
          editing={(editing ?? undefined) as any}
          onSave={upsert}
          onCancel={() => {
            setShowForm(false)
            setEditing(null)
          }}
        />
      </Modal>

      {/* Bouton flottant pour ajouter un programme - Mobile uniquement */}
      {viewMode !== "grids" && (
        <div className="fixed bottom-6 right-6 z-50 lg:hidden">
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              setEditing(null)
              setShowForm(true)
            }}
            leftIcon={<Plus className="w-6 h-6" />}
            className="rounded-full w-16 h-16 shadow-2xl hover:shadow-3xl hover:scale-110 transition-all font-bold text-xl"
            title="Ajouter un nouveau programme"
          >
            +
          </Button>
        </div>
      )}

      <footer className="mt-4 py-3 text-center text-xs text-[var(--muted)] border-t border-[var(--border)]">
        <div className="container mx-auto px-4">
          <p>© {new Date().getFullYear()} Broadcast SN+ — Version 3.0</p>
          <div className="mt-2">
            <KeyboardShortcutsHelp />
          </div>
        </div>
      </footer>

      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--bg)',
            color: 'var(--fg)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: '#F2B705',
              secondary: '#000',
            },
          },
        }}
      />

      {/* Modal de création de grille */}
      <Modal
        isOpen={showCreateGridModal}
        onClose={() => {
          setShowCreateGridModal(false)
          setNewGridData({
            name: '',
            type: 'weekly',
            startDate: '',
            endDate: '',
          })
        }}
        title="Créer une nouvelle grille"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
              Nom de la grille *
            </label>
            <input
              type="text"
              value={newGridData.name}
              onChange={(e) => setNewGridData({ ...newGridData, name: e.target.value })}
              placeholder="Ex: Grille Semaine 1 - Janvier 2025"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--card-bg-solid)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
              Type de grille *
            </label>
            <select
              value={newGridData.type}
              onChange={(e) => setNewGridData({ ...newGridData, type: e.target.value as 'weekly' | 'special' | 'ramadan' })}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--card-bg-solid)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="weekly">Hebdomadaire</option>
              <option value="special">Spéciale</option>
              <option value="ramadan">Ramadan</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Date de début *
              </label>
              <input
                type="date"
                value={newGridData.startDate}
                onChange={(e) => setNewGridData({ ...newGridData, startDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--card-bg-solid)',
                color: 'var(--text-primary)',
              }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Date de fin *
              </label>
              <input
                type="date"
                value={newGridData.endDate}
                onChange={(e) => setNewGridData({ ...newGridData, endDate: e.target.value })}
                min={newGridData.startDate}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--card-bg-solid)',
                color: 'var(--text-primary)',
              }}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateGridModal(false)
                setNewGridData({
                  name: '',
                  type: 'weekly',
                  startDate: '',
                  endDate: '',
                })
              }}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateGrid}
              disabled={!newGridData.name || !newGridData.startDate || !newGridData.endDate}
            >
              Créer la grille
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default AppModernV3

