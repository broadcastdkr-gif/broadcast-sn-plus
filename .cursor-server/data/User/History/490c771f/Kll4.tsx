import React, { useEffect, useMemo, useState, useCallback, useRef } from "react"
import { toMinutes, formatDuration } from "../legacy/lib/time"
import { buildCategoryTheme, deriveTypeColor, rgbArrayToCss } from "../legacy/lib/colorPalette"
import { loadCategories } from "../legacy/lib/storage"
import { Card, Badge, Button, Modal } from "./ui"
import { 
  Clock, AlertCircle, CheckCircle2, Play, Radio, XCircle, ZoomIn, ZoomOut, Info, ChevronRight,
  Tv, Video, Film, Music, Mic, Settings, Power, Send, ChevronLeft, Calendar, Edit, Trash2, Move, ArrowRight, Lock, Unlock,
  Download, Filter, Eye, EyeOff, RefreshCw, Maximize2, Minimize2, FileText, Grid3x3
} from "lucide-react"
import { cn } from "../lib/utils"
import apiClient from "../lib/api"
import { useUIModeStore } from "../lib/uiModeStore"

interface Program {
  id: string
  title: string
  start: string
  end?: string
  duration?: number
  category: string
  typeDiffusion?: string
  description?: string
  days: string[]
  opStatus?: "PLANNED" | "CONFIRMED" | "IN_PRODUCTION" | "READY" | "ON_AIR" | "DONE" | "CANCELED" | "DELAYED" | "OVERRUN" | "SKIPPED" | "MANUAL_OVERRIDE"
  gridId?: string
  updatedAt?: string
  lastModifiedAt?: string
}

interface ConflictInfo {
  ids?: Set<string> | string[]
}

type CategoryStyles = Record<string, any>

interface WeekAgendaModernProps {
  programs: Program[]
  weekDays?: string[]
  startHour?: number
  endHour?: number
  visibleIds?: Set<string> | string[]
  conflicts?: ConflictInfo
  categoryStyles?: CategoryStyles
  onStatusChange?: (programId: string, newStatus: Program['opStatus']) => void
  userRole?: string
  selectedDay?: string
  onSelectDay?: (day: string) => void
  onEdit?: (program: Program) => void
  onDelete?: (programId: string) => void
  onMoveProgram?: (programId: string, newDay: string, newStart?: string) => void
}

interface ProgramOccurrence {
  program: Program
  day: string
}

const DEFAULT_WEEK_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]
const SLOT_MINUTES = 15 // Slots toutes les 15 minutes pour affichage précis

const minutesToLabel = (total: number) => {
  const sanitized = Math.max(0, Math.round(total))
  const hours = Math.floor(sanitized / 60) % 24
  const minutes = sanitized % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

const ensureSet = (ids?: Set<string> | string[]) => {
  if (ids instanceof Set) return ids
  if (Array.isArray(ids)) return new Set(ids)
  return new Set<string>()
}

/**
 * Extrait les flags Ramadan depuis la description
 */
function extractRamadanFlags(description?: string): any {
  if (!description || typeof description !== 'string') return null
  const match = description.match(/\[RAMADAN_FLAGS\]([\s\S]*?)\[\/RAMADAN_FLAGS\]/)
  if (!match) return null
  try {
    return JSON.parse(match[1])
  } catch {
    return null
  }
}

/**
 * Vérifie si un programme est Ramadan
 */
function isRamadanProgram(program: Program): boolean {
  const flags = extractRamadanFlags(program.description)
  return flags?.isRamadan === true
}

// Configuration élégante des statuts avec style broadcast - utilisant les variables CSS cohérentes
const STATUS_CONFIG = {
  PLANNED: { 
    label: "Planifié", 
    color: "status-planned border",
    icon: Clock,
    broadcastColor: "#94a3b8"
  },
  CONFIRMED: { 
    label: "Confirmé", 
    color: "status-confirmed border",
    icon: CheckCircle2,
    broadcastColor: "#3b82f6"
  },
  IN_PRODUCTION: { 
    label: "En prod", 
    color: "status-production border",
    icon: Play,
    broadcastColor: "#f59e0b"
  },
  READY: { 
    label: "Prêt", 
    color: "status-ready border",
    icon: CheckCircle2,
    broadcastColor: "#10b981"
  },
  ON_AIR: { 
    label: "ON AIR", 
    color: "status-onair border animate-pulse",
    icon: Radio,
    broadcastColor: "#ef4444"
  },
  DONE: { 
    label: "Terminé", 
    color: "status-done border",
    icon: CheckCircle2,
    broadcastColor: "#6b7280"
  },
  CANCELED: { 
    label: "Annulé", 
    color: "status-canceled border line-through",
    icon: XCircle,
    broadcastColor: "#dc2626"
  },
  DELAYED: {
    label: "En retard",
    color: "status-delayed border",
    icon: AlertCircle,
    broadcastColor: "#f59e0b" // amber-500
  },
  OVERRUN: {
    label: "Dépassement",
    color: "status-overrun border",
    icon: AlertCircle,
    broadcastColor: "#ef4444" // red-500
  },
  SKIPPED: {
    label: "Sauté",
    color: "status-skipped border line-through",
    icon: XCircle,
    broadcastColor: "#6b7280" // gray-500
  },
  MANUAL_OVERRIDE: {
    label: "Override manuel",
    color: "status-override border",
    icon: Settings,
    broadcastColor: "#8b5cf6" // violet-500
  },
} as const

// Configuration des types de broadcast (style OnTheAir)
const BROADCAST_TYPE_CONFIG = {
  LIVE: {
    label: "LIVE",
    icon: Radio,
    color: "#ef4444",
    bgColor: "rgba(239, 68, 68, 0.1)",
    borderColor: "rgba(239, 68, 68, 0.5)",
    pattern: "diagonal-stripes"
  },
  PAD: {
    label: "PAD",
    icon: Video,
    color: "#3b82f6",
    bgColor: "rgba(59, 130, 246, 0.1)",
    borderColor: "rgba(59, 130, 246, 0.5)",
    pattern: "solid"
  },
  REPLAY: {
    label: "REPLAY",
    icon: Film,
    color: "#8b5cf6",
    bgColor: "rgba(139, 92, 246, 0.1)",
    borderColor: "rgba(139, 92, 246, 0.5)",
    pattern: "dashed"
  },
  ADS: {
    label: "ADS",
    icon: Tv,
    color: "#f59e0b",
    bgColor: "rgba(245, 158, 11, 0.1)",
    borderColor: "rgba(245, 158, 11, 0.5)",
    pattern: "dotted"
  },
  AUTO: {
    label: "AUTO",
    icon: Settings,
    color: "#6b7280",
    bgColor: "rgba(107, 114, 128, 0.1)",
    borderColor: "rgba(107, 114, 128, 0.5)",
    pattern: "solid"
  }
}

const WeekAgendaModern: React.FC<WeekAgendaModernProps> = ({
  programs,
  weekDays = DEFAULT_WEEK_DAYS,
  startHour = 5,
  endHour = 24,
  visibleIds,
  conflicts,
  categoryStyles,
  onStatusChange,
  userRole,
  selectedDay,
  onSelectDay,
  onEdit,
  onDelete,
  onMoveProgram,
}) => {
  const canChangeStatus = ["ADMIN", "PROGRAMMER", "PRODUCTION"].includes(userRole || "")
  const { mode: uiMode, isRegieMode } = useUIModeStore()
  const onAirProgramRef = useRef<HTMLDivElement | null>(null)
  
  // État pour le zoom
  const [zoomLevel, setZoomLevel] = useState(1)
  const [hoveredProgram, setHoveredProgram] = useState<string | null>(null)
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null)
  const [showBroadcastOptions, setShowBroadcastOptions] = useState(false)
  const [showOptionsMenu, setShowOptionsMenu] = useState(false)
  const [showConflicts, setShowConflicts] = useState(true)
  const [showFreeTime, setShowFreeTime] = useState(true)
  const [programToDelete, setProgramToDelete] = useState<string | null>(null)
  const [showMoveMenu, setShowMoveMenu] = useState<string | null>(null)
  const [moveTargetDay, setMoveTargetDay] = useState<string | null>(null)
  const [moveTargetTime, setMoveTargetTime] = useState<string | null>(null)
  // États pour la surbrillance lors de la navigation
  const [highlightedDay, setHighlightedDay] = useState<string | null>(null)
  const [highlightedTimeRange, setHighlightedTimeRange] = useState<{ start: number; end: number } | null>(null)
  const [isHighlightLocked, setIsHighlightLocked] = useState(false)
  
  // Heure actuelle
  const [currentTime, setCurrentTime] = useState(() => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  })
  
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date()
      setCurrentTime(now.getHours() * 60 + now.getMinutes())
    }, 60000) // Mise à jour chaque minute
    return () => clearInterval(interval)
  }, [])

  // Appliquer le mode UI au body pour les styles CSS
  useEffect(() => {
    document.body.setAttribute('data-ui-mode', uiMode)
    return () => {
      document.body.removeAttribute('data-ui-mode')
    }
  }, [uiMode])

  // Scroll automatique vers le programme ON AIR en mode RÉGIE
  useEffect(() => {
    if (isRegieMode() && onAirProgramRef.current) {
      setTimeout(() => {
        onAirProgramRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
      }, 500)
    }
  }, [isRegieMode, programs])
  
  // Jour actuel
  const currentDayIndex = useMemo(() => {
    const today = new Date().getDay()
    const dayMap: Record<number, string> = {
      0: 'Dimanche',
      1: 'Lundi',
      2: 'Mardi',
      3: 'Mercredi',
      4: 'Jeudi',
      5: 'Vendredi',
      6: 'Samedi',
    }
    const todayName = dayMap[today]
    return weekDays.indexOf(todayName)
  }, [weekDays])

  // Calculer les dates pour chaque jour de la semaine
  const getDateForDay = useCallback((dayName: string): number => {
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
    const today = new Date()
    const todayDayIndex = today.getDay()
    const targetDayIndex = days.indexOf(dayName)
    
    // Calculer le décalage en jours
    const offset = targetDayIndex - todayDayIndex
    const targetDate = new Date(today)
    targetDate.setDate(today.getDate() + offset)
    
    return targetDate.getDate()
  }, [])
  
  // Fonctions de zoom
  const handleZoomIn = useCallback(() => {
    setZoomLevel((prev) => Math.min(prev + 0.1, 2))
  }, [])
  
  const handleZoomOut = useCallback(() => {
    setZoomLevel((prev) => Math.max(prev - 0.1, 0.5))
  }, [])

  // Navigation entre les jours
  const currentSelectedDayIndex = useMemo(() => {
    if (!selectedDay) return currentDayIndex
    return weekDays.indexOf(selectedDay)
  }, [selectedDay, weekDays, currentDayIndex])

  const handlePreviousDay = useCallback(() => {
    if (!onSelectDay) return
    const currentIndex = currentSelectedDayIndex >= 0 ? currentSelectedDayIndex : 0
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : weekDays.length - 1
    onSelectDay(weekDays[prevIndex])
  }, [onSelectDay, currentSelectedDayIndex, weekDays])

  const handleNextDay = useCallback(() => {
    if (!onSelectDay) return
    const currentIndex = currentSelectedDayIndex >= 0 ? currentSelectedDayIndex : 0
    const nextIndex = currentIndex < weekDays.length - 1 ? currentIndex + 1 : 0
    onSelectDay(weekDays[nextIndex])
  }, [onSelectDay, currentSelectedDayIndex, weekDays])

  const handleDayClick = useCallback((day: string) => {
    if (onSelectDay) {
      onSelectDay(day)
    }
  }, [onSelectDay])

  // Référence pour le scroll automatique vers le jour sélectionné
  const gridContainerRef = React.useRef<HTMLDivElement>(null)
  const selectedDayColumnRef = React.useRef<HTMLDivElement>(null)

  // Scroll automatique vers le jour sélectionné
  useEffect(() => {
    if (selectedDay && selectedDayColumnRef.current && gridContainerRef.current) {
      // Attendre que le DOM soit mis à jour
      setTimeout(() => {
        selectedDayColumnRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center'
        })
      }, 100)
    }
  }, [selectedDay])
  
  // Calcul de la position de l'heure actuelle
  const currentTimeRow = useMemo(() => {
    if (currentTime < startHour * 60 || currentTime > endHour * 60) return null
    const relativeTime = currentTime - startHour * 60
    return Math.floor(relativeTime / SLOT_MINUTES)
  }, [currentTime, startHour, endHour])

  const handleStatusChange = async (programId: string, newStatus: Program['opStatus']) => {
    if (!canChangeStatus || !newStatus) return

    try {
      const token = localStorage.getItem('token')
      await apiClient.post(
        `/v3/programs/${programId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      onStatusChange?.(programId, newStatus)
    } catch (error) {
      console.error('Erreur changement statut:', error)
    }
  }

  const handleEdit = useCallback((program: Program, e: React.MouseEvent) => {
    e.stopPropagation()
    onEdit?.(program)
  }, [onEdit])

  const handleDeleteClick = useCallback((programId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setProgramToDelete(programId)
  }, [])

  const handleConfirmDelete = useCallback(() => {
    if (programToDelete && onDelete) {
      onDelete(programToDelete)
      setProgramToDelete(null)
    }
  }, [programToDelete, onDelete])

  const handleCancelDelete = useCallback(() => {
    setProgramToDelete(null)
  }, [])

  const handleMoveClick = useCallback((programId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const program = programs.find(p => p.id === programId)
    setShowMoveMenu(programId)
    setMoveTargetDay(null)
    setMoveTargetTime(program?.start || null)
  }, [programs])

  const handleMoveConfirm = useCallback((programId: string) => {
    if (moveTargetDay && onMoveProgram) {
      onMoveProgram(programId, moveTargetDay, moveTargetTime || undefined)
      setShowMoveMenu(null)
      setMoveTargetDay(null)
      setMoveTargetTime(null)
    }
  }, [moveTargetDay, moveTargetTime, onMoveProgram])

  const handleMoveCancel = useCallback(() => {
    setShowMoveMenu(null)
    setMoveTargetDay(null)
    setMoveTargetTime(null)
  }, [])

  // Générer les heures disponibles pour le déplacement
  const availableHours = useMemo(() => {
    const hours: string[] = []
    for (let h = startHour; h < endHour; h++) {
      for (let m = 0; m < 60; m += 15) {
        hours.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
      }
    }
    return hours
  }, [startHour, endHour])

  const getQuickActions = (program: Program) => {
    if (!canChangeStatus) return null

    const currentStatus = program.opStatus || 'PLANNED'
    const actions: Array<{ status: Program['opStatus']; label: string; icon: React.ReactNode }> = []

    switch (currentStatus) {
      case 'PLANNED':
        actions.push({ status: 'CONFIRMED', label: 'Confirmer', icon: <CheckCircle2 className="w-3 h-3" /> })
        break
      case 'CONFIRMED':
        actions.push({ status: 'IN_PRODUCTION', label: 'En Prod', icon: <Play className="w-3 h-3" /> })
        break
      case 'IN_PRODUCTION':
        actions.push({ status: 'READY', label: 'Prêt', icon: <CheckCircle2 className="w-3 h-3" /> })
        break
      case 'READY':
        actions.push({ status: 'ON_AIR', label: 'ON AIR', icon: <Radio className="w-3 h-3" /> })
        break
      case 'ON_AIR':
        actions.push({ status: 'DONE', label: 'Terminé', icon: <CheckCircle2 className="w-3 h-3" /> })
        break
    }

    // Actions spéciales broadcast (disponibles pour tous les statuts sauf terminé/annulé)
    if (currentStatus !== 'CANCELED' && currentStatus !== 'DONE' && currentStatus !== 'SKIPPED') {
      // Actions broadcast uniquement pour ADMIN et PRODUCTION
      if (userRole === 'ADMIN' || userRole === 'PRODUCTION') {
        actions.push({ status: 'DELAYED', label: 'En retard', icon: <AlertCircle className="w-3 h-3" /> })
        actions.push({ status: 'OVERRUN', label: 'Dépassement', icon: <AlertCircle className="w-3 h-3" /> })
        actions.push({ status: 'SKIPPED', label: 'Sauter', icon: <XCircle className="w-3 h-3" /> })
        actions.push({ status: 'MANUAL_OVERRIDE', label: 'Override', icon: <Settings className="w-3 h-3" /> })
      }
      actions.push({ status: 'CANCELED', label: 'Annuler', icon: <XCircle className="w-3 h-3" /> })
    }

    return actions
  }

  const weekDaySet = useMemo(() => new Set(weekDays), [weekDays])
  const [styles, setStyles] = useState<CategoryStyles>(() => categoryStyles || loadCategories())

  useEffect(() => {
    if (categoryStyles) {
      setStyles(categoryStyles)
      return
    }
    const refresh = () => setStyles(loadCategories())
    window.addEventListener("grille:categories-updated", refresh)
    return () => window.removeEventListener("grille:categories-updated", refresh)
  }, [categoryStyles])

  const visibleSet = useMemo(() => {
    if (visibleIds instanceof Set) return visibleIds
    if (Array.isArray(visibleIds)) return new Set(visibleIds)
    return new Set(programs.map((p) => p.id))
  }, [visibleIds, programs])

  const conflictSet = useMemo(() => ensureSet(conflicts?.ids), [conflicts])
  const totalMinutes = Math.max(0, (endHour - startHour) * 60)
  const slotCount = Math.max(0, Math.ceil(totalMinutes / SLOT_MINUTES))
  const slots = useMemo(() => {
    return Array.from({ length: slotCount }, (_, index) => startHour * 60 + index * SLOT_MINUTES)
  }, [slotCount, startHour])

  const occurrences = useMemo<ProgramOccurrence[]>(() => {
    const seen = new Set<string>()
    return programs.flatMap((program, programIndex) => {
      if (!program?.id || !visibleSet.has(program.id)) return []
      
      // Normaliser le programme pour s'assurer qu'il a les propriétés attendues
      const normalizedProgram: Program = {
        ...program,
        // Utiliser startTime si start n'existe pas (compatibilité backend)
        start: (program as any).start || (program as any).startTime || '00:00',
        // Utiliser endTime si end n'existe pas (compatibilité backend)
        end: program.end || (program as any).endTime,
        // Utiliser durationMin si duration n'existe pas (compatibilité backend)
        duration: program.duration || (program as any).durationMin || 60,
      }
      
      const days = Array.isArray(normalizedProgram.days) ? normalizedProgram.days : []
      return days
        .filter((day) => weekDaySet.has(day))
        .map((day) => {
          // Créer une clé unique pour éviter les doublons
          const uniqueKey = `${normalizedProgram.id}-${day}-${normalizedProgram.start}-${programIndex}`
          if (seen.has(uniqueKey)) {
            // Si cette combinaison existe déjà, ne pas l'ajouter
            return null
          }
          seen.add(uniqueKey)
          return { program: normalizedProgram, day }
        })
        .filter((occ): occ is ProgramOccurrence => occ !== null)
    })
  }, [programs, visibleSet, weekDaySet])

  const programsByDay = useMemo(() => {
    const map = new Map<string, ProgramOccurrence[]>()
    for (const day of weekDays) {
      map.set(day, [])
    }
    for (const occurrence of occurrences) {
      const list = map.get(occurrence.day)
      if (list) list.push(occurrence)
    }
    for (const [, list] of map) {
      list.sort((a, b) => {
        // Les programmes sont déjà normalisés dans occurrences, donc start devrait toujours exister
        const startA = a.program.start || '00:00'
        const startB = b.program.start || '00:00'
        return startA.localeCompare(startB)
      })
    }
    return map
  }, [occurrences, weekDays])

  // Calculer les positions horizontales pour éviter les superpositions
  // Utilise un algorithme basé sur les groupes de chevauchement
  const programPositions = useMemo(() => {
    const positions = new Map<string, { left: number; width: number; index: number; total: number }>()
    const gridStartMin = startHour * 60
    const gridEndMin = endHour * 60

    // Fonction pour vérifier si deux programmes se chevauchent
    const doOverlap = (aStart: number, aEnd: number, bStart: number, bEnd: number): boolean => {
      return !(aEnd <= bStart || aStart >= bEnd)
    }

    for (const day of weekDays) {
      const dayPrograms = programsByDay.get(day) || []
      
      // Préparer les programmes avec leurs horaires ajustés
      const programsWithTimes = dayPrograms.map((occurrence) => {
        const program = occurrence.program
        const startMin = toMinutes(program.start || "00:00")
        const computedEnd = program.end ? toMinutes(program.end) : startMin + (program.duration || 60)
        const endMin = Math.max(startMin, computedEnd)
        const adjustedStartMin = Math.max(startMin, gridStartMin)
        const adjustedEndMin = Math.min(endMin, gridEndMin)
        
        return {
          occurrence,
          adjustedStartMin,
          adjustedEndMin,
          startMin,
          endMin
        }
      }).filter(p => p.adjustedEndMin > p.adjustedStartMin)
      
      // Créer une matrice de chevauchement
      const overlapMatrix: boolean[][] = []
      for (let i = 0; i < programsWithTimes.length; i++) {
        overlapMatrix[i] = []
        for (let j = 0; j < programsWithTimes.length; j++) {
          if (i === j) {
            overlapMatrix[i][j] = false
          } else {
            const a = programsWithTimes[i]
            const b = programsWithTimes[j]
            overlapMatrix[i][j] = doOverlap(
              a.adjustedStartMin, a.adjustedEndMin,
              b.adjustedStartMin, b.adjustedEndMin
            )
          }
        }
      }
      
      // Trouver les composantes connexes (groupes de programmes qui se chevauchent directement ou indirectement)
      const visited = new Set<number>()
      const groups: number[][] = []
      
      const dfs = (node: number, group: number[]) => {
        if (visited.has(node)) return
        visited.add(node)
        group.push(node)
        
        for (let i = 0; i < programsWithTimes.length; i++) {
          if (overlapMatrix[node][i] && !visited.has(i)) {
            dfs(i, group)
          }
        }
      }
      
      for (let i = 0; i < programsWithTimes.length; i++) {
        if (!visited.has(i)) {
          const group: number[] = []
          dfs(i, group)
          if (group.length > 1) {
            // Seulement créer un groupe s'il y a au moins 2 programmes qui se chevauchent
            groups.push(group)
          }
        }
      }
      
      // Calculer les positions pour chaque groupe
      for (const group of groups) {
        // Trier les programmes du groupe par heure de début
        const sortedGroup = group
          .map(idx => ({ idx, program: programsWithTimes[idx] }))
          .sort((a, b) => a.program.adjustedStartMin - b.program.adjustedStartMin)
        
        const total = sortedGroup.length
        sortedGroup.forEach((item, index) => {
          const key = `${item.program.occurrence.program.id}-${day}`
          positions.set(key, {
            left: (index / total) * 100,
            width: (1 / total) * 100,
            index,
            total
          })
        })
      }
    }
    
    return positions
  }, [programsByDay, weekDays, startHour, endHour])

  // Composant Programme Card style OnTheAir Manager (mémorisé pour performance)
  const ProgramCard: React.FC<{ program: Program; day: string }> = React.memo(({ program, day }) => {
    const startMin = toMinutes(program.start || "00:00")
    const computedEnd = program.end ? toMinutes(program.end) : startMin + (program.duration || 60)
    const endMin = Math.max(startMin, computedEnd)
    const duration = Math.max(SLOT_MINUTES, endMin - startMin)
    
    // Calculer la position relative dans la grille
    const gridStartMin = startHour * 60
    const gridEndMin = endHour * 60
    
    // Si le programme se termine avant le début de la grille ou commence après la fin, ne pas l'afficher
    if (endMin <= gridStartMin || startMin >= gridEndMin) return null
    
    // Ajuster le début et la fin pour qu'ils soient dans les limites de la grille
    const adjustedStartMin = Math.max(startMin, gridStartMin)
    const adjustedEndMin = Math.min(endMin, gridEndMin)
    const adjustedDuration = adjustedEndMin - adjustedStartMin
    
    // Calculer la position dans la grille
    const relativeStart = adjustedStartMin - gridStartMin
    const rowStart = Math.floor(relativeStart / SLOT_MINUTES)
    const rowSpan = Math.max(1, Math.ceil(adjustedDuration / SLOT_MINUTES))
    
    // Vérifier que le programme est visible dans la grille
    if (rowStart < 0 || rowStart >= slotCount) return null
    if (rowStart + rowSpan > slotCount) {
      // Ajuster le rowSpan si nécessaire
      const maxRowSpan = slotCount - rowStart
      if (maxRowSpan <= 0) return null
    }

    const dayIndex = weekDays.indexOf(day)
    if (dayIndex === -1) return null

    // Récupérer la position calculée pour éviter les superpositions
    const positionKey = `${program.id}-${day}`
    const position = programPositions.get(positionKey)
    const hasOverlap = position && position.total > 1

    const theme = buildCategoryTheme(program.category || "Divers", styles?.[program.category])
    const isConflict = conflictSet.has(program.id)
    const categoryColor = styles?.[program.category] || theme.color || [148, 163, 184]
    const typeColor = deriveTypeColor(program.typeDiffusion || "Autre")
    const status = program.opStatus ?? "PLANNED"
    const statusInfo = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG]
    const isHovered = hoveredProgram === `${program.id}-${day}`
    const isToday = dayIndex === currentDayIndex
    const isSelected = selectedProgram === `${program.id}-${day}`
    
    // Configuration du type de broadcast
    const broadcastType = (program.typeDiffusion || "PAD").toUpperCase()
    const broadcastConfig = BROADCAST_TYPE_CONFIG[broadcastType as keyof typeof BROADCAST_TYPE_CONFIG] || BROADCAST_TYPE_CONFIG.PAD
    
    // Calculer la hauteur minimale nécessaire pour le contenu
    const finalRowSpan = Math.min(rowSpan, slotCount - rowStart)
    
    if (finalRowSpan <= 0) return null
    
    // Calcul de la progression si en cours (utiliser les valeurs ajustées)
    // Vérifier si le statut est ON_AIR (peut être "ON_AIR" ou "AIRED" selon le backend)
    const isOnAir = status === "ON_AIR" || (status as string) === "AIRED"
    const progress = isOnAir && currentTime >= adjustedStartMin && currentTime <= adjustedEndMin
      ? ((currentTime - adjustedStartMin) / adjustedDuration) * 100
      : null
    
    // Déterminer si le programme est passé, en cours, ou futur
    const isPast = isToday && currentTime > adjustedEndMin
    const isFuture = isToday && currentTime < adjustedStartMin
    const isCurrentlyOnAir = isToday && currentTime >= adjustedStartMin && currentTime <= adjustedEndMin && isOnAir

    // Calculer les styles de position horizontale
    // Utiliser des marges pour éviter les superpositions et rester dans la colonne
    const horizontalStyle = hasOverlap && position
      ? {
          left: `${position.left}%`,
          width: `${position.width}%`,
          marginLeft: position.index === 0 ? '8px' : '2px',
          marginRight: position.index === position.total - 1 ? '8px' : '2px',
          boxSizing: 'border-box' as const,
        }
      : {
          marginLeft: '8px',
          marginRight: '8px',
          width: 'calc(100% - 16px)',
          boxSizing: 'border-box' as const,
        }

    return (
      <div
        ref={isCurrentlyOnAir && isRegieMode() ? onAirProgramRef : null}
        className={cn(
          "absolute rounded-xl shadow-md transition-all duration-200",
          "backdrop-blur-sm",
          "hover:shadow-xl hover:scale-[1.01] group cursor-pointer",
          "overflow-y-auto overflow-x-hidden flex flex-col",
          isConflict
            ? "border-2 border-red-500 bg-red-50/95 dark:bg-red-950/50 ring-2 ring-red-500/40 animate-pulse"
            : "border-2 border-[var(--card-border)]",
          isToday && !isConflict && "ring-1 ring-amber-400/40",
          isHovered && "ring-2 ring-blue-400/60",
          isSelected && "ring-2 ring-blue-500 shadow-2xl",
          // Différenciation visuelle : programmes passés, ON AIR, futurs
          isPast && !isConflict && "opacity-50 grayscale-[0.3]",
          isCurrentlyOnAir && "ring-2 ring-red-500 animate-pulse shadow-red-500/20 program-onair bg-red-50/90 dark:bg-red-950/60",
          isFuture && !isConflict && !isCurrentlyOnAir && "opacity-100",
          isRegieMode() && isCurrentlyOnAir && "program-onair"
        )}
        style={{
          gridColumn: dayIndex + 2,
          gridRow: `${Math.max(2, rowStart + 2)} / span ${finalRowSpan}`, // Commence à la ligne 2 (après l'en-tête)
          ...horizontalStyle,
          zIndex: isCurrentlyOnAir ? 30 : 20, // Au-dessus des lignes grises (14-15) et de la ligne NOW (25)
          position: 'relative', // Nécessaire pour que z-index fonctionne
          borderLeftColor: isConflict 
            ? "#ef4444" 
            : isCurrentlyOnAir
            ? "#EF4444" // Rouge pour ON AIR
            : Array.isArray(categoryColor)
            ? `rgb(${categoryColor.join(",")})`
            : categoryColor,
          borderLeftWidth: isCurrentlyOnAir ? "6px" : "5px", // Bordure plus épaisse pour ON AIR
          backgroundColor: isConflict 
            ? undefined
            : isCurrentlyOnAir
            ? "rgba(239, 68, 68, 0.1)" // Fond rouge léger pour ON AIR
            : isPast
            ? "rgba(148, 163, 184, 0.1)" // Fond gris léger pour programmes passés
            : broadcastConfig.bgColor,
          borderColor: isCurrentlyOnAir 
            ? "#EF4444" // Rouge pour ON AIR
            : broadcastConfig.borderColor,
          maxHeight: '100%',
          minHeight: '100%',
        }}
        onMouseEnter={() => {
          setHoveredProgram(`${program.id}-${day}`)
          // Mettre à jour la surbrillance seulement si elle n'est pas verrouillée
          if (!isHighlightLocked) {
            setHighlightedDay(day)
            // Calculer la plage horaire du programme
            const startMin = toMinutes(program.start || "00:00")
            const computedEnd = program.end ? toMinutes(program.end) : startMin + (program.duration || 60)
            const endMin = Math.max(startMin, computedEnd)
            setHighlightedTimeRange({ start: startMin, end: endMin })
          }
        }}
        onMouseLeave={() => {
          setHoveredProgram(null)
          // La surbrillance reste affichée même après avoir quitté le survol
          // pour une meilleure lecture. Elle ne sera mise à jour que lors du survol d'un nouveau programme
          // ou supprimée si on clique ailleurs ou si on déverrouille
        }}
        onClick={(e) => {
          // Double-clic pour verrouiller/déverrouiller la surbrillance
          if (e.detail === 2) {
            setIsHighlightLocked(!isHighlightLocked)
            if (!isHighlightLocked) {
              // Verrouiller la surbrillance actuelle
              setHighlightedDay(day)
              const startMin = toMinutes(program.start || "00:00")
              const computedEnd = program.end ? toMinutes(program.end) : startMin + (program.duration || 60)
              const endMin = Math.max(startMin, computedEnd)
              setHighlightedTimeRange({ start: startMin, end: endMin })
            } else {
              // Déverrouiller et supprimer la surbrillance
              setHighlightedDay(null)
              setHighlightedTimeRange(null)
            }
          } else {
            // Simple clic pour sélectionner/désélectionner
            setSelectedProgram(isSelected ? null : `${program.id}-${day}`)
          }
        }}
      >
        {/* Barre de progression ON AIR */}
        {isCurrentlyOnAir && progress !== null && (
          <div className="absolute top-0 left-0 right-0 h-2 bg-red-500/30 rounded-t-xl overflow-hidden z-10">
            <div 
              className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-t-xl shadow-lg animate-pulse"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Header avec titre et statut */}
        <div className={cn(
          "flex justify-between items-start gap-2 p-2",
          finalRowSpan < 2 && "flex-col gap-1 p-1.5",
          finalRowSpan >= 3 && "p-2.5"
        )}>
          <div className="min-w-0 flex-1">
            <div className={cn(
              "flex items-start gap-1.5 mb-1",
              finalRowSpan < 2 && "flex-col gap-0.5"
            )}>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(() => {
                  const flags = extractRamadanFlags(program.description)
                  if (flags?.isRamadan) {
                    return (
                      <span className="text-xs font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded flex-shrink-0" title="Programme Ramadan">
                        🌙
                      </span>
                    )
                  }
                  return null
                })()}
                {(() => {
                  const flags = extractRamadanFlags(program.description)
                  if (flags?.isCritical) {
                    return <span className="text-xs text-red-600 flex-shrink-0" title="Programme critique">🔴</span>
                  }
                  if (flags?.isEvent) {
                    return <span className="text-xs text-amber-600 flex-shrink-0" title="Événement">⭐</span>
                  }
                  if (flags?.isCommercial) {
                    return <span className="text-xs text-green-600 flex-shrink-0" title="Commercial">💰</span>
                  }
                  return null
                })()}
              <h4 className={cn(
                "font-bold leading-snug text-[var(--card-text)] break-words flex-1",
                finalRowSpan >= 4 ? "text-sm" : finalRowSpan >= 2 ? "text-xs" : "text-[10px]",
                isConflict && "text-red-900 dark:text-red-200",
                isOnAir && "text-red-700 dark:text-red-300 font-extrabold",
                isRegieMode() && "regie-title"
              )}
              style={{
                lineHeight: finalRowSpan >= 4 ? '1.4' : finalRowSpan >= 2 ? '1.3' : '1.2',
                fontSize: finalRowSpan >= 4 ? '0.875rem' : finalRowSpan >= 2 ? '0.75rem' : '0.625rem',
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                hyphens: 'auto'
              }}>
                {program.title}
              </h4>
              {isToday && finalRowSpan >= 2 && (
                <Badge variant="accent" size="sm" className={cn(
                  "font-semibold flex-shrink-0",
                  finalRowSpan >= 3 ? "text-[10px] px-1.5 py-0.5" : "text-[9px] px-1 py-0.5"
                )}>
                  Aujourd'hui
                </Badge>
              )}
            </div>
            
            {/* Timeline précise - affichage conditionnel selon l'espace */}
            {finalRowSpan >= 2 && (
              <div className={cn(
                "flex items-center gap-1.5 text-[var(--text-secondary)]",
                finalRowSpan >= 3 ? "text-[10px]" : "text-[9px]",
                isRegieMode() && "regie-time"
              )}>
                <Clock size={finalRowSpan >= 3 ? 12 : 10} className="text-[var(--muted)] flex-shrink-0" />
                <span 
                  className="font-mono font-bold break-words"
                  style={{ color: 'var(--card-text)' }}
                >
                  {program.start} – {program.end || minutesToLabel(adjustedStartMin + adjustedDuration)}
                </span>
                <span className="text-[var(--muted)]">•</span>
                <span className="font-semibold text-[var(--text-secondary)] break-words">{formatDuration(adjustedDuration)}</span>
              </div>
            )}
          </div>

          {/* Badge statut broadcast */}
          <div className={cn(
            "flex flex-shrink-0 gap-1",
            finalRowSpan >= 2 ? "flex-col items-end" : "flex-row items-center"
          )}>
            {statusInfo && (
              <Badge 
                className={cn(
                  "font-bold border-2 shadow-sm",
                  finalRowSpan >= 2 ? "text-[11px] px-2 py-1" : "text-[10px] px-1.5 py-0.5",
                  statusInfo.color
                )}
              >
                {React.createElement(statusInfo.icon, { 
                  size: finalRowSpan >= 2 ? 12 : 10, 
                  className: finalRowSpan >= 2 ? "mr-1" : "mr-0.5" 
                })}
                {statusInfo.label}
              </Badge>
            )}
            {/* Badge "Modifié" UNIQUEMENT sur le programme en cours (ON AIR) - condition très stricte */}
            {(() => {
              // Vérification TRÈS stricte : doit être exactement dans la plage horaire actuelle ET avoir le statut ON_AIR
              // Ne pas afficher si le programme est passé ou futur
              if (isPast || isFuture) return null
              
              // Doit être exactement dans la plage horaire actuelle
              const isInTimeRange = isToday && 
                                    currentTime >= adjustedStartMin && 
                                    currentTime < adjustedEndMin
              
              if (!isInTimeRange) return null
              
              // Doit avoir le statut ON_AIR ou AIRED
              const hasOnAirStatus = status === "ON_AIR" || (status as string) === "AIRED"
              if (!hasOnAirStatus) return null
              
              // Vérifier la date de modification
              const modifiedDate = program.updatedAt || program.lastModifiedAt
              if (!modifiedDate) return null
              
              const modified = new Date(modifiedDate)
              const now = new Date()
              const hoursSinceModified = (now.getTime() - modified.getTime()) / (1000 * 60 * 60)
              
              // Afficher le badge si modifié dans les dernières 24h
              if (hoursSinceModified > 24) return null
              
              return (
                <Badge
                  className={cn(
                    "font-semibold border border-blue-400/50 bg-blue-500/20 text-blue-400",
                    finalRowSpan >= 2 ? "text-[10px] px-1.5 py-0.5" : "text-[9px] px-1 py-0.5"
                  )}
                  title={`Modifié ${hoursSinceModified < 1 
                    ? `il y a ${Math.round(hoursSinceModified * 60)} min` 
                    : `il y a ${Math.round(hoursSinceModified)}h`}`}
                >
                  Modifié
                </Badge>
              )
            })()}
            {isConflict && (
              <Badge variant="error" size="sm" className={cn(
                "animate-pulse font-bold",
                finalRowSpan >= 2 ? "text-[11px] px-2 py-1" : "text-[10px] px-1.5 py-0.5"
              )}>
                <AlertCircle size={finalRowSpan >= 2 ? 12 : 10} className={finalRowSpan >= 2 ? "mr-1" : "mr-0.5"} />
                {finalRowSpan >= 2 && "Conflit"}
              </Badge>
            )}
          </div>
        </div>

        {/* Type de broadcast avec icône - affichage conditionnel */}
        {finalRowSpan >= 2 && (
        <div className={cn(
          "flex items-center gap-1.5 flex-wrap",
          finalRowSpan >= 3 ? "px-2.5 pb-2" : "px-2 pb-1.5"
        )}>
          {React.createElement(broadcastConfig.icon, { 
            size: finalRowSpan >= 3 ? 14 : 12, 
            className: "text-[var(--text-secondary)] flex-shrink-0",
            style: { color: broadcastConfig.color }
          })}
          <Badge
            variant="default"
            size="sm"
            className={cn(
              "font-mono font-bold border break-words",
              finalRowSpan >= 3 ? "text-[11px] px-2 py-1" : "text-[10px] px-1.5 py-0.5"
            )}
            style={{
              backgroundColor: broadcastConfig.bgColor,
              color: broadcastConfig.color,
              borderColor: broadcastConfig.borderColor,
              borderWidth: "1.5px"
            }}
          >
            {broadcastConfig.label}
          </Badge>
          <Badge
            variant="default"
            size="sm"
            className={cn(
              "font-semibold border break-words",
              finalRowSpan >= 3 ? "text-[11px] px-2 py-1" : "text-[10px] px-1.5 py-0.5"
            )}
            style={{
              backgroundColor: Array.isArray(categoryColor)
                ? `rgba(${categoryColor[0]}, ${categoryColor[1]}, ${categoryColor[2]}, 0.2)`
                : undefined,
              color: Array.isArray(categoryColor)
                ? `rgb(${categoryColor[0]}, ${categoryColor[1]}, ${categoryColor[2]})`
                : undefined,
              borderColor: Array.isArray(categoryColor)
                ? `rgba(${categoryColor[0]}, ${categoryColor[1]}, ${categoryColor[2]}, 0.4)`
                : undefined,
            }}
          >
            {program.category || "Divers"}
          </Badge>
        </div>
        )}

        {/* Actions rapides broadcast */}
        {(canChangeStatus && getQuickActions(program) && finalRowSpan >= 3) || (onEdit || onDelete) ? (
          <div className={cn(
            "flex flex-wrap gap-1.5 mt-auto border-t border-[var(--border)] opacity-0 group-hover:opacity-100 transition-opacity",
            finalRowSpan >= 3 ? "pt-2 px-2.5 pb-2" : "pt-1.5 px-2 pb-1.5"
          )}>
            {canChangeStatus && getQuickActions(program) && finalRowSpan >= 3 && getQuickActions(program)?.slice(0, 2).map((action) => (
              <Button
                key={action.status}
                variant="ghost"
                size="sm"
                className={cn(
                  "font-semibold break-words",
                  finalRowSpan >= 4 ? "h-6 text-[10px] px-2" : "h-5 text-[9px] px-1.5"
                )}
                onClick={(e) => {
                  e.stopPropagation()
                  handleStatusChange(program.id, action.status)
                }}
                leftIcon={action.icon}
              >
                {action.label}
              </Button>
            ))}
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "font-semibold text-[var(--status-confirmed-text)] hover:bg-[var(--status-confirmed-bg)] break-words",
                  finalRowSpan >= 4 ? "h-6 text-[10px] px-2" : "h-5 text-[9px] px-1.5"
                )}
                onClick={(e) => handleEdit(program, e)}
                leftIcon={<Edit className={finalRowSpan >= 4 ? "w-3 h-3" : "w-2.5 h-2.5"} />}
                title="Modifier"
              >
                Modifier
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "font-semibold text-[var(--status-onair-text)] hover:bg-[var(--status-onair-bg)] break-words",
                  finalRowSpan >= 4 ? "h-6 text-[10px] px-2" : "h-5 text-[9px] px-1.5"
                )}
                onClick={(e) => handleDeleteClick(program.id, e)}
                leftIcon={<Trash2 className={finalRowSpan >= 4 ? "w-3 h-3" : "w-2.5 h-2.5"} />}
                title="Supprimer"
              >
                Supprimer
              </Button>
            )}
            {onMoveProgram && (
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 break-words",
                  finalRowSpan >= 4 ? "h-6 text-[10px] px-2" : "h-5 text-[9px] px-1.5"
                )}
                onClick={(e) => handleMoveClick(program.id, e)}
                leftIcon={<Move className={finalRowSpan >= 4 ? "w-3 h-3" : "w-2.5 h-2.5"} />}
                title="Déplacer"
              >
                Déplacer
              </Button>
            )}
          </div>
        ) : null}
      </div>
    )
  }, (prevProps, nextProps) => {
    // Comparaison optimisée pour éviter les re-renders inutiles
    // Retourne true si les props sont égales (pas besoin de re-render)
    return (
      prevProps.program.id === nextProps.program.id &&
      prevProps.program.title === nextProps.program.title &&
      prevProps.program.start === nextProps.program.start &&
      prevProps.program.end === nextProps.program.end &&
      prevProps.program.opStatus === nextProps.program.opStatus &&
      prevProps.program.updatedAt === nextProps.program.updatedAt &&
      prevProps.day === nextProps.day
    )
  })

  return (
    <div className="w-full space-y-4 animate-fade-in week-agenda-container">
      {/* Header style OnTheAir Manager - Design amélioré */}
      <Card variant="elevated" className="border-none shadow-xl" style={{ backgroundColor: 'var(--card-bg-solid)' }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--card-border)', background: 'var(--surface)' }}>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-3.5 h-3.5 rounded-full bg-red-500 animate-pulse shadow-lg shadow-red-500/50" />
                <div className="absolute inset-0 w-3.5 h-3.5 rounded-full bg-red-400 animate-ping opacity-75" />
              </div>
              <h2 className="text-xl font-bold tracking-wide drop-shadow-lg" style={{ color: 'var(--text-primary)' }}>
                BROADCAST MANAGER
              </h2>
            </div>
            <div className="h-8 w-px" style={{ background: 'var(--border)' }} />
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg backdrop-blur-sm" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderWidth: '1px', borderStyle: 'solid' }}>
              <Clock className="w-4 h-4 text-slate-300 dark:text-slate-400" />
              <span className="text-sm font-semibold text-slate-200 dark:text-slate-300">
                <span className="font-mono text-slate-100 dark:text-slate-200">{String(startHour).padStart(2, "0")}:00</span>
                <span className="mx-2 text-slate-400">→</span>
                <span className="font-mono text-slate-100 dark:text-slate-200">{String(endHour).padStart(2, "0")}:00</span>
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Navigation entre les jours */}
            {onSelectDay && (
              <div className="flex items-center gap-2 mr-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handlePreviousDay}
                  className="text-white hover:bg-slate-700/60 dark:hover:bg-slate-800/60"
                  leftIcon={<ChevronLeft className="w-4 h-4" />}
                  title="Jour précédent"
                />
                <div className="flex items-center gap-1.5 bg-slate-800/60 dark:bg-slate-900/60 rounded-lg px-3 py-1.5 border border-slate-700/50 dark:border-slate-800/50 backdrop-blur-sm">
                  <Calendar className="w-4 h-4 text-slate-300 dark:text-slate-400" />
                  <div className="flex items-center gap-1.5">
                    {weekDays.map((day, index) => {
                      const isSelected = selectedDay ? day === selectedDay : index === currentDayIndex
                      const isToday = index === currentDayIndex
                      return (
                        <button
                          key={day}
                          onClick={() => handleDayClick(day)}
                          className={cn(
                            "px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-200",
                            isSelected
                              ? "bg-amber-500 text-black shadow-lg scale-105"
                              : "text-slate-300 dark:text-slate-400 hover:bg-slate-700/60 dark:hover:bg-slate-800/60",
                            isToday && !isSelected && "ring-1 ring-amber-400/50"
                          )}
                          title={day}
                        >
                          {day.slice(0, 3)}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNextDay}
                  className="text-white hover:bg-slate-700/60 dark:hover:bg-slate-800/60"
                  leftIcon={<ChevronRight className="w-4 h-4" />}
                  title="Jour suivant"
                />
              </div>
            )}
            {/* Bouton pour verrouiller/déverrouiller la surbrillance */}
            {highlightedDay && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsHighlightLocked(!isHighlightLocked)
                  if (isHighlightLocked) {
                    // Déverrouiller et supprimer la surbrillance
                    setHighlightedDay(null)
                    setHighlightedTimeRange(null)
                  }
                }}
                className={cn(
                  "text-white transition-all",
                  isHighlightLocked 
                    ? "bg-blue-600/40 hover:bg-blue-600/60 ring-2 ring-blue-400/50" 
                    : "hover:bg-slate-700/60 dark:hover:bg-slate-800/60"
                )}
                leftIcon={isHighlightLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                title={isHighlightLocked ? "Déverrouiller la surbrillance" : "Verrouiller la surbrillance"}
              >
                {isHighlightLocked ? "Verrouillé" : "Verrouiller"}
              </Button>
            )}
            
            {/* Options - Menu déroulant amélioré */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                className={cn(
                  "text-white hover:bg-slate-700 transition-all",
                  showOptionsMenu && "bg-slate-700 ring-2 ring-slate-500"
                )}
                leftIcon={<Settings className="w-4 h-4" />}
              >
                Options
              </Button>
              
              {/* Menu déroulant */}
              {showOptionsMenu && (
                <>
                  {/* Overlay pour fermer le menu */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowOptionsMenu(false)}
                  />
                  {/* Menu */}
                  <div className="absolute right-0 top-full mt-2 w-64 bg-slate-800 dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-700 dark:border-slate-800 z-50 overflow-hidden">
                    <div className="p-2 space-y-1">
                      {/* Section Affichage */}
                      <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Affichage
                      </div>
                      
                      <button
                        onClick={() => {
                          setShowConflicts(!showConflicts)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        {showConflicts ? (
                          <Eye className="w-4 h-4 text-green-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-slate-500" />
                        )}
                        <span>{showConflicts ? "Masquer" : "Afficher"} les conflits</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          setShowFreeTime(!showFreeTime)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        {showFreeTime ? (
                          <Eye className="w-4 h-4 text-green-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-slate-500" />
                        )}
                        <span>{showFreeTime ? "Masquer" : "Afficher"} les temps libres</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          setShowBroadcastOptions(!showBroadcastOptions)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Power className={cn(
                          "w-4 h-4",
                          showBroadcastOptions ? "text-green-400" : "text-slate-400"
                        )} />
                        <span>Infos broadcast</span>
                      </button>
                      
                      {/* Séparateur */}
                      <div className="h-px bg-slate-700 dark:bg-slate-800 my-2" />
                      
                      {/* Section Actions */}
                      <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Actions
                      </div>
                      
                      <button
                        onClick={() => {
                          setZoomLevel(1)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <RefreshCw className="w-4 h-4 text-blue-400" />
                        <span>Réinitialiser le zoom</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          setHighlightedDay(null)
                          setHighlightedTimeRange(null)
                          setIsHighlightLocked(false)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <RefreshCw className="w-4 h-4 text-amber-400" />
                        <span>Réinitialiser la vue</span>
                      </button>
                      
                      {/* Séparateur */}
                      <div className="h-px bg-slate-700 dark:bg-slate-800 my-2" />
                      
                      {/* Section Export */}
                      <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Export
                      </div>
                      
                      <button
                        onClick={() => {
                          const dataStr = JSON.stringify(programs, null, 2)
                          const dataBlob = new Blob([dataStr], { type: 'application/json' })
                          const url = URL.createObjectURL(dataBlob)
                          const link = document.createElement('a')
                          link.href = url
                          link.download = `grille-${new Date().toISOString().split('T')[0]}.json`
                          link.click()
                          URL.revokeObjectURL(url)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4 text-green-400" />
                        <span>Exporter en JSON</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          const csvHeaders = ['ID', 'Titre', 'Catégorie', 'Jour', 'Heure début', 'Heure fin', 'Durée', 'Statut']
                          const csvRows = programs.map(p => {
                            const days = p.days.join(', ')
                            return [
                              p.id,
                              `"${p.title}"`,
                              p.category,
                              `"${days}"`,
                              p.start,
                              p.end || '',
                              p.duration || '',
                              p.opStatus || ''
                            ].join(',')
                          })
                          const csvContent = [csvHeaders.join(','), ...csvRows].join('\n')
                          const dataBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
                          const url = URL.createObjectURL(dataBlob)
                          const link = document.createElement('a')
                          link.href = url
                          link.download = `grille-${new Date().toISOString().split('T')[0]}.csv`
                          link.click()
                          URL.revokeObjectURL(url)
                          setShowOptionsMenu(false)
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-700 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <FileText className="w-4 h-4 text-blue-400" />
                        <span>Exporter en CSV</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            {/* Zoom - Design amélioré */}
            <div className="flex items-center gap-1.5 bg-slate-800/60 dark:bg-slate-900/60 rounded-lg px-2 py-1.5 border border-slate-700/50 dark:border-slate-800/50 backdrop-blur-sm shadow-inner">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
                disabled={zoomLevel <= 0.5}
                className="h-8 w-8 p-0 text-white hover:bg-slate-700/60 dark:hover:bg-slate-800/60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                title="Zoom arrière"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-700/40 dark:bg-slate-800/40 border border-slate-600/30 dark:border-slate-700/30">
                <span className="text-xs font-mono font-bold text-slate-200 dark:text-slate-300 min-w-[3.5rem] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
                disabled={zoomLevel >= 2}
                className="h-8 w-8 p-0 text-white hover:bg-slate-700/60 dark:hover:bg-slate-800/60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                title="Zoom avant"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Options broadcast (si activé) */}
        {showBroadcastOptions && (
          <div className="p-4 bg-slate-800/50 border-b border-slate-700">
            <div className="grid grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <Power className="w-4 h-4 text-green-400 animate-pulse" />
                <span className="text-xs text-slate-300">Playout: <span className="text-green-400 font-semibold">Actif</span></span>
              </div>
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-red-400" />
                <span className="text-xs text-slate-300">Live: <span className="text-red-400 font-semibold">2 canaux</span></span>
              </div>
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-slate-300">PAD: <span className="text-blue-400 font-semibold">Auto</span></span>
              </div>
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-amber-400" />
                <span className="text-xs text-slate-300">ADS: <span className="text-amber-400 font-semibold">12 spots</span></span>
              </div>
            </div>
          </div>
        )}

        {/* Conteneur avec en-tête et grille fusionnés - scroll horizontal et vertical gérés ici */}
        <div 
          ref={gridContainerRef}
          className="week-agenda-container"
          style={{
            background: 'var(--bg)',
            overflow: 'auto', // Utiliser overflow au lieu de overflowX et overflowY séparément
            width: '100%',
            maxWidth: '100%',
            height: 'calc(100vh - 300px)', // Hauteur fixe pour forcer le scroll vertical
            position: 'relative',
            isolation: 'isolate' // Crée un nouveau contexte d'empilement pour les sticky
          }}
        >
          {/* Grille unifiée avec en-tête et cellules */}
          <div
            className="grid gap-0"
            style={{
              gridTemplateColumns: `80px repeat(${weekDays.length}, 1fr)`,
              gridTemplateRows: `auto repeat(${slotCount}, ${Math.round(40 * zoomLevel)}px)`,
              width: '100%',
              minWidth: `${80 + (weekDays.length * Math.round(280 * zoomLevel))}px`,
              flexShrink: 0,
              paddingBottom: '1rem',
              backgroundColor: 'transparent',
              position: 'relative'
            }}
            onClick={(e) => {
              // Si on clique sur la grille (pas sur un programme) et que la surbrillance n'est pas verrouillée, la supprimer
              if ((e.target as HTMLElement).closest('.absolute') === null && !isHighlightLocked) {
                setHighlightedDay(null)
                setHighlightedTimeRange(null)
              }
            }}
          >
            {/* Ligne d'en-tête - Sticky en haut */}
            {/* Colonne Timeline de l'en-tête */}
            <div 
              style={{ 
                gridColumn: 1,
                gridRow: 1,
                paddingRight: '0.5rem',
                paddingLeft: '0.25rem',
                paddingTop: '0.75rem',
                paddingBottom: '0.75rem',
                position: 'sticky',
                top: 0,
                left: 0,
                zIndex: 35, // Z-index le plus élevé pour le coin haut-gauche
                backgroundColor: 'rgb(15 23 42)', // Fond solide opaque pour dark mode (slate-900)
                borderRight: '2px solid rgb(51 65 85)', // border-slate-700
                borderBottom: '2px solid rgb(51 65 85)', // border-slate-700
                backdropFilter: 'blur(8px)', // Flou d'arrière-plan
                WebkitBackdropFilter: 'blur(8px)'
              }}
              className="flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-md bg-slate-700/50 dark:bg-slate-800/50 border border-slate-600/50 dark:border-slate-700/50">
                <Clock className="w-3 h-3 text-slate-300 dark:text-slate-400" />
                <span className="text-xs font-bold text-slate-200 dark:text-slate-300 uppercase tracking-tight leading-tight text-center">
                  Heure
                </span>
                <span className="text-xs font-bold text-slate-200 dark:text-slate-300 uppercase tracking-tight leading-tight text-center">
                  / Jour
                </span>
              </div>
            </div>
            
            {/* Colonnes des jours dans l'en-tête */}
            {weekDays.map((day, index) => {
              const count = programsByDay.get(day)?.length || 0
              const isToday = index === currentDayIndex
              const isSelected = selectedDay ? day === selectedDay : isToday
              const isHighlighted = highlightedDay === day
              const ref = isSelected ? selectedDayColumnRef : null
              const dayDate = getDateForDay(day)
              return (
                <div 
                  key={`header-${day}`}
                  ref={ref}
                  style={{
                    gridColumn: index + 2,
                    gridRow: 1,
                    boxSizing: 'border-box',
                    position: 'sticky',
                    top: 0,
                    zIndex: 28, // Plus élevé que les heures mais moins que le coin
                    paddingTop: '0.5rem',
                    paddingBottom: '0.5rem',
                    backgroundColor: isSelected
                      ? 'rgb(217 119 6)' // amber-600 pour selected
                      : isToday
                      ? 'rgb(220 38 38)' // red-600 pour today
                      : isHighlighted
                      ? 'rgb(37 99 235)' // blue-600 pour highlighted
                      : 'rgb(15 23 42)', // slate-900 par défaut
                    borderBottom: '2px solid rgb(51 65 85)', // border-slate-700
                    backdropFilter: 'blur(8px)', // Flou d'arrière-plan pour meilleure lisibilité
                    WebkitBackdropFilter: 'blur(8px)'
                  }}
                  className={cn(
                    "text-center transition-all duration-200",
                    "flex flex-row items-center justify-center gap-2",
                    "h-full w-full",
                    isSelected
                      ? "shadow-2xl ring-2 ring-amber-400/60"
                      : isToday
                      ? "shadow-xl ring-1 ring-red-400/40"
                      : isHighlighted
                      ? "shadow-2xl ring-2 ring-blue-400/70 scale-[1.02]"
                      : ""
                  )}
                >
                  {/* Jour - en gras */}
                    <h3 className={cn(
                    "font-extrabold text-sm leading-tight transition-colors",
                      isSelected
                        ? "text-amber-100 dark:text-amber-200 drop-shadow-lg"
                        : isToday 
                        ? "text-red-100 dark:text-red-200 drop-shadow-lg"
                        : isHighlighted
                        ? "text-blue-100 dark:text-blue-200 drop-shadow-lg"
                        : "text-white dark:text-slate-200"
                    )}>
                      {day}
                    </h3>
                  
                  {/* Date */}
                  <div className={cn(
                    "text-sm font-bold font-mono transition-colors",
                    isSelected
                      ? "text-amber-200 dark:text-amber-100 drop-shadow-lg"
                      : isToday 
                      ? "text-red-200 dark:text-red-100 drop-shadow-lg"
                      : isHighlighted
                      ? "text-blue-200 dark:text-blue-100 drop-shadow-lg"
                      : "text-slate-300 dark:text-slate-100"
                  )}>
                    {dayDate}
                  </div>
                  
                  {/* Compteur de programmes - aligné horizontalement */}
                  <div className={cn(
                    "flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold transition-colors",
                    isSelected
                      ? "bg-amber-500/30 text-amber-100 dark:text-amber-200 border border-amber-400/50"
                      : isToday
                      ? "bg-red-500/30 text-red-100 dark:text-red-200 border border-red-400/50"
                      : isHighlighted
                      ? "bg-blue-500/30 text-blue-100 dark:text-blue-200 border border-blue-400/50"
                      : "bg-slate-600/50 dark:bg-slate-700/50 text-slate-300 dark:text-slate-400 border border-slate-500/50 dark:border-slate-600/50"
                  )}>
                    <span className="font-mono text-[10px]">{count}</span>
                    <span className="text-[8px] uppercase tracking-wide opacity-75">
                      {count <= 1 ? 'prog' : 'progs'}
                    </span>
                  </div>
                  
                  {/* Indicateurs visuels */}
                  {isSelected && (
                    <div className="relative">
                      <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-lg shadow-amber-500/70" />
                      <div className="absolute inset-0 w-2 h-2 rounded-full bg-amber-400 animate-ping opacity-75" />
                    </div>
                  )}
                  {isToday && !isSelected && !isHighlighted && (
                    <div className="relative">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-lg shadow-red-500/70" />
                    </div>
                  )}
                  {isHighlighted && !isSelected && (
                    <div className="relative">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 opacity-70" />
                    </div>
                  )}
                </div>
              )
            })}
            {/* Timeline précise (style OnTheAir) - Ligne 2 et suivantes */}
            {slots.map((min, slotIndex) => {
              const hour = Math.floor(min / 60)
              const minutes = min % 60
              const isFullHour = minutes === 0
              const isHalfHour = minutes === 30
              const isQuarterHour = minutes === 15 || minutes === 45
              // Afficher tous les intervalles de 15 minutes
              const is15MinInterval = minutes % 15 === 0
              const showLabel = is15MinInterval
              const gridRow = slotIndex + 2 // Commence à la ligne 2 (après l'en-tête)
              
              // Vérifier si cette heure est dans la plage surlignée
              const isHighlighted = highlightedTimeRange && 
                min >= highlightedTimeRange.start && 
                min < highlightedTimeRange.end

              return (
                <React.Fragment key={min}>
                  <div
                    className={cn(
                      "sticky left-0 flex items-center justify-center pr-2 pl-2 font-mono font-bold border-r-2 transition-all duration-200",
                      isHighlighted
                        ? "bg-gradient-to-r from-blue-100 to-blue-50 dark:from-blue-900/90 dark:to-blue-800/90 border-blue-400 dark:border-blue-500 text-blue-900 dark:text-blue-100 h-full shadow-lg ring-2 ring-blue-400/50 dark:ring-blue-500/50 backdrop-blur-sm scale-[1.02]"
                        : isFullHour 
                        ? "bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-900/95 dark:to-slate-800/95 border-slate-400 dark:border-slate-600 text-slate-900 dark:text-white h-full shadow-md backdrop-blur-sm" 
                        : isHalfHour
                        ? "bg-slate-50/90 dark:bg-slate-900/90 border-slate-300 dark:border-slate-700 border-dashed"
                        : isQuarterHour
                        ? "bg-slate-50/80 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 border-dotted"
                        : is15MinInterval
                        ? "bg-slate-50/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 border-dotted"
                        : "bg-transparent border-slate-200 dark:border-slate-800"
                    )}
                    style={{ 
                      gridColumn: 1,
                      gridRow: gridRow,
                      position: 'sticky',
                      left: 0,
                      zIndex: 20, // Z-index pour la colonne des heures (moins que les headers mais visible)
                      backgroundColor: isFullHour 
                        ? 'rgb(248 250 252)' // Fond solide pour light mode
                        : isHalfHour || isQuarterHour || is15MinInterval
                        ? 'rgba(248, 250, 252, 0.95)' // Fond plus opaque pour meilleure lisibilité
                        : 'transparent',
                      backdropFilter: isFullHour || isHalfHour || isQuarterHour || is15MinInterval ? 'blur(8px)' : 'none',
                      WebkitBackdropFilter: isFullHour || isHalfHour || isQuarterHour || is15MinInterval ? 'blur(8px)' : 'none'
                    }}
                  >
                    {showLabel && (
                      <span className={cn(
                        "flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors",
                        isFullHour && "bg-white/90 dark:bg-slate-800/90 shadow-md",
                        isHighlighted && "bg-blue-200/80 dark:bg-blue-800/80 shadow-lg"
                      )}>
                        {isFullHour && (
                          <Clock className={cn(
                            "w-4 h-4 transition-colors",
                            isHighlighted 
                              ? "text-blue-700 dark:text-blue-200" 
                              : "text-slate-700 dark:text-slate-200"
                          )} />
                        )}
                        <span className={cn(
                          "font-bold transition-colors",
                          isHighlighted
                            ? "text-blue-900 dark:text-blue-50 text-sm"
                            : isFullHour 
                            ? "text-slate-900 dark:text-slate-50 text-sm font-extrabold" 
                            : isHalfHour || isQuarterHour
                            ? "text-slate-700 dark:text-slate-300 text-xs font-semibold"
                            : "text-slate-600 dark:text-slate-400 text-xs"
                        )}>
                          {hour.toString().padStart(2, "0")}:{String(minutes).padStart(2, "0")}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Cellules pour chaque jour */}
                  {weekDays.map((day, dayIndex) => {
                    const isToday = dayIndex === currentDayIndex
                    const isSelected = selectedDay ? day === selectedDay : isToday
                    const isCurrentTimeSlot = currentTimeRow !== null && 
                      slotIndex === currentTimeRow && 
                      isToday
                    const is15MinInterval = minutes % 15 === 0
                    // Vérifier si cette cellule doit être surlignée
                    const isCellHighlighted = highlightedDay === day && 
                      highlightedTimeRange && 
                      min >= highlightedTimeRange.start && 
                      min < highlightedTimeRange.end

                    return (
                      <div
                        key={`${day}-${min}`}
                        className={cn(
                          "relative transition-all duration-200",
                          // Garder seulement les indicateurs visuels essentiels, pas les cages
                          isCellHighlighted && "bg-gradient-to-br from-blue-100/80 via-blue-50/60 to-blue-100/80 dark:from-blue-900/60 dark:via-blue-800/50 dark:to-blue-900/60 border-blue-300 dark:border-blue-600 border-b-2 ring-2 ring-blue-400/50 dark:ring-blue-500/50 shadow-md",
                          isCurrentTimeSlot && !isCellHighlighted && "border-l border-blue-400/30 dark:border-blue-500/20"
                        )}
                        style={{
                          gridColumn: dayIndex + 2,
                          gridRow: gridRow,
                          backgroundColor: 'transparent',
                          border: 'none',
                        }}
                      >
                        {/* Indicateur de l'heure actuelle - discrètement intégré dans la bordure */}
                      </div>
                    )
                  })}
                  
                  {/* Séparateurs horaires - Ligne épaisse pour heures pleines, fine pour demi-heures */}
                  {isFullHour && (
                    <div
                      style={{
                        gridColumn: `1 / ${weekDays.length + 2}`, // S'étend sur toutes les colonnes
                        gridRow: gridRow,
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '1px',
                        backgroundColor: '#475569', // slate-600 (plus foncé, moins visible)
                        opacity: 0.4, // Réduire l'opacité pour moins gêner
                        zIndex: 15,
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                  {isHalfHour && (
                    <div
                      style={{
                        gridColumn: `1 / ${weekDays.length + 2}`, // S'étend sur toutes les colonnes
                        gridRow: gridRow,
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '1px',
                        backgroundColor: '#64748B', // slate-500
                        opacity: 0.3, // Réduire l'opacité pour moins gêner
                        zIndex: 14,
                        pointerEvents: 'none',
                        borderStyle: 'dashed',
                        borderWidth: '0 0 1px 0'
                      }}
                    />
                  )}
                </React.Fragment>
              )
            })}

            {/* Ligne "MAINTENANT" - Rouge, uniquement sur le programme en cours */}
            {(() => {
              // Trouver le programme actuellement ON AIR
              const onAirProgram = occurrences.find(({ program, day }) => {
                const dayIndex = weekDays.indexOf(day)
                if (dayIndex === -1) return false
                
                const isToday = dayIndex === currentDayIndex
                if (!isToday) return false
                
                const startMin = toMinutes(program.start || "00:00")
                const computedEnd = program.end ? toMinutes(program.end) : startMin + (program.duration || 60)
                const endMin = Math.max(startMin, computedEnd)
                
                const status = program.opStatus ?? "PLANNED"
                const isOnAir = status === "ON_AIR" || (status as string) === "AIRED"
                
                return isOnAir && currentTime >= startMin && currentTime < endMin
              })
              
              if (!onAirProgram || currentTimeRow === null) return null
              
              const { program, day } = onAirProgram
              const dayIndex = weekDays.indexOf(day)
              if (dayIndex === -1) return null
              
              // Calculer la position du programme
              const startMin = toMinutes(program.start || "00:00")
              const gridStartMin = startHour * 60
              const relativeStart = Math.max(startMin, gridStartMin) - gridStartMin
              const rowStart = Math.floor(relativeStart / SLOT_MINUTES)
              
              return (
                <div
                  style={{
                    gridColumn: dayIndex + 2, // Colonne du jour du programme ON AIR
                    gridRow: currentTimeRow + 2, // Ligne de l'heure actuelle
                    position: 'absolute',
                    top: 0,
                    left: '8px', // Marge gauche pour correspondre au programme
                    right: '8px', // Marge droite pour correspondre au programme
                    height: '3px',
                    backgroundColor: '#EF4444', // red-500
                    zIndex: 26, // Au-dessus des séparateurs mais en dessous des programmes
                    pointerEvents: 'none',
                    boxShadow: '0 0 8px rgba(239, 68, 68, 0.6), 0 0 4px rgba(239, 68, 68, 0.4)',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                  }}
                  className="animate-pulse"
                >
                  {/* Label "MAINTENANT" */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      top: '-12px',
                      backgroundColor: '#EF4444',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    MAINTENANT
                  </div>
                </div>
              )
            })()}

            {/* Programmes */}
            {occurrences.map(({ program, day }, index) => {
              // Créer une clé unique en combinant l'ID du programme, le jour, l'heure de début et l'index
              // L'index garantit l'unicité même si le même programme apparaît plusieurs fois
              const uniqueKey = `program-${program.id}-${day}-${program.start || '00:00'}-${index}`
              return (
                <ProgramCard 
                  key={uniqueKey} 
                  program={program} 
                  day={day} 
                />
              )
            })}
          </div>
        </div>
      </Card>

      {/* Modal de confirmation de suppression */}
      {programToDelete && (
        <Modal
          isOpen={!!programToDelete}
          onClose={handleCancelDelete}
          title="Confirmer la suppression"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-slate-700 dark:text-slate-300">
              Êtes-vous sûr de vouloir supprimer ce programme ? Cette action est irréversible.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="ghost"
                onClick={handleCancelDelete}
              >
                Annuler
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmDelete}
                leftIcon={<Trash2 className="w-4 h-4" />}
              >
                Supprimer
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de déplacement de programme */}
      {showMoveMenu && onMoveProgram && (() => {
        const programToMove = programs.find(p => p.id === showMoveMenu)
        if (!programToMove) return null
        
        return (
          <Modal
            key={showMoveMenu}
            isOpen={!!showMoveMenu}
            onClose={handleMoveCancel}
            title="Déplacer le programme"
            size="md"
          >
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Programme : <span className="text-slate-900 dark:text-slate-100">{programToMove.title}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Actuellement : {programToMove.days.join(', ')} à {programToMove.start}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Nouveau jour
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {weekDays.map((day) => (
                      <button
                        key={day}
                        onClick={() => setMoveTargetDay(day)}
                        className={cn(
                          "px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                          moveTargetDay === day
                            ? "bg-amber-500 text-black shadow-lg scale-105"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        )}
                      >
                        {day.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Nouvelle heure (optionnel)
                  </label>
                  <select
                    value={moveTargetTime || programToMove.start}
                    onChange={(e) => setMoveTargetTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                  >
                    {availableHours.map((hour) => (
                      <option key={hour} value={hour}>
                        {hour}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="ghost"
                  onClick={handleMoveCancel}
                >
                  Annuler
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleMoveConfirm(showMoveMenu)}
                  disabled={!moveTargetDay}
                  leftIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Déplacer
                </Button>
              </div>
            </div>
          </Modal>
        )
      })()}
    </div>
  )
}

export default WeekAgendaModern
