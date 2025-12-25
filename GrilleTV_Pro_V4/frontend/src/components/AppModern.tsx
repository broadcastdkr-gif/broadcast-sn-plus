import React, { useEffect, useMemo, useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { Modal, Loading } from './ui'
import Header from './Header'
import LegendBar from './LegendBar'
import DayView from '../legacy/DayView'
import WeekAgendaModern from './WeekAgendaModern'
import ProgramFormModern from './ProgramFormModern'
import Login from '../legacy/Login'
import Dashboard from './Dashboard'
import KeyboardShortcutsHelp from './KeyboardShortcutsHelp'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { exportToCSV, exportToJSON } from '../lib/export'
import { DAYS, START_HOUR, END_HOUR } from '../legacy/config'
import {
  saveProgramsToCloud,
  loadProgramsFromCloud,
  onGlobalGrilleChange,
  onAuthChange,
  logoutUser,
} from '../legacy/lib/firebase.js'
import { exportWeekToPdf } from '../legacy/lib/pdf.js'
import { loadCategories, savePrograms } from '../legacy/lib/storage.js'
import { detectConflicts, computeFreeTime } from '../legacy/lib/schedule.js'
import toast from 'react-hot-toast'

// Types
export interface Program {
  id: string
  title: string
  category: string
  typeDiffusion?: string
  start: string
  end: string
  duration: number
  description?: string
  days: string[]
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

interface User {
  email?: string
  displayName?: string
}

const AppModern: React.FC = () => {
  const [programs, setPrograms] = useState<Program[]>([])
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return (localStorage.getItem("grille-theme") as "light" | "dark") || "dark"
    } catch {
      return "dark"
    }
  })
  const [user, setUser] = useState<User | null>(null)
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
  const [viewMode, setViewMode] = useState<"week" | "day" | "dashboard">("week")
  const [selectedDay, setSelectedDay] = useState<string>(DAYS[0])
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)

  // 🔐 Auth + chargement initial
  useEffect(() => {
    let unsub: () => void = () => {}
    ;(async () => {
      unsub = await onAuthChange(async (u: User | null) => {
        if (u) {
          setUser(u)
          toast.success(`Connecté : ${u.displayName || u.email}`)

          const cloud = await loadProgramsFromCloud()
          const normalized: Program[] = (cloud || []).map((p: any) => ({
            id: p.id || crypto.randomUUID(),
            title: p.title || "Sans titre",
            category: p.category || "Divers",
            typeDiffusion: p.typeDiffusion || "Autre",
            start: p.start || "08:00",
            end: p.end || "09:00",
            duration: p.duration || 60,
            description: p.description || "",
            days: Array.isArray(p.days)
              ? p.days
              : typeof p.days === "string"
              ? [p.days]
              : ["Lundi"],
          }))

          setPrograms(normalized)
          savePrograms(normalized)

          // 🔄 écoute temps réel
          onGlobalGrilleChange((newData: any[]) => {
            if (!Array.isArray(newData)) return
            const norm = newData.map((p) => ({
              ...p,
              days: Array.isArray(p.days)
                ? p.days
                : typeof p.days === "string"
                ? [p.days]
                : ["Lundi"],
            }))
            setPrograms(norm as Program[])
            savePrograms(norm)
          })
        } else {
          setUser(null)
          setPrograms([])
        }
        setBooting(false)
      })
    })()
    return () => unsub()
  }, [])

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

  // 🔍 Filtres appliqués
  const visibleIds = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase()
    return new Set(
      programs
        .filter((p) => {
          if (!p?.id) return false
          const matchesType =
            filters.type === "ALL" || p.typeDiffusion === filters.type
          const matchesCategory =
            filters.category === "ALL" || p.category === filters.category
          if (!matchesType || !matchesCategory) return false
          if (!searchTerm) return true
          return [p.title, p.description, p.category, p.typeDiffusion]
            .filter(Boolean)
            .some((field) =>
              (field as string).toLowerCase().includes(searchTerm)
            )
        })
        .map((p) => p.id)
    )
  }, [programs, filters])

  // 🧭 Gestion filtres
  const handleFiltersChange = (patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }

  // 🧩 CRUD
  const duplicateProgram = (id: string) => {
    const source = programs.find((p) => p.id === id)
    if (!source) return
    const clone: Program = {
      ...source,
      id: crypto.randomUUID(),
      title: `${source.title || "Programme"} (copie)`,
    }
    setPrograms((prev) => {
      const next = [...prev, clone]
      savePrograms(next)
      saveProgramsToCloud(next)
      return next
    })
    toast.success("📄 Programme dupliqué")
  }

  const upsert = (p: Program) => {
    setPrograms((prev) => {
      const next = [...prev]
      const i = next.findIndex((x) => x.id === p.id)
      if (i >= 0) next[i] = p
      else next.push(p)
      savePrograms(next)
      saveProgramsToCloud(next)
      toast.success("✅ Programme sauvegardé !")
      return next
    })
    setShowForm(false)
    setEditing(null)
  }

  const remove = (id: string) => {
    const next = programs.filter((x) => x.id !== id)
    setPrograms(next)
    saveProgramsToCloud(next)
    toast("🗑 Programme supprimé")
  }

  const handleThemeToggle = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"))
  }

  const handleExportPDF = () => {
    exportWeekToPdf(programs)
    toast.success("📄 Export PDF en cours...")
  }

  const handleSaveCloud = () => {
    saveProgramsToCloud(programs)
    toast.success("☁️ Sauvegardé dans le cloud")
  }

  const handleSync = () => {
    toast("📡 Synchronisation automatique activée")
  }

  const handleLogout = () => {
    logoutUser()
    toast.success("👋 Déconnexion réussie")
  }

  const handleExportCSV = () => {
    exportToCSV(programs)
    toast.success("📊 Export CSV téléchargé")
  }

  const handleExportJSON = () => {
    exportToJSON(programs)
    toast.success("📄 Export JSON téléchargé")
  }

  const handleNextDay = () => {
    const currentIndex = DAYS.indexOf(selectedDay)
    if (currentIndex < DAYS.length - 1) {
      setSelectedDay(DAYS[currentIndex + 1])
    }
  }

  const handlePrevDay = () => {
    const currentIndex = DAYS.indexOf(selectedDay)
    if (currentIndex > 0) {
      setSelectedDay(DAYS[currentIndex - 1])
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
      setViewMode((prev) => (prev === "week" ? "day" : prev === "day" ? "dashboard" : "week"))
    },
    onNextDay: handleNextDay,
    onPrevDay: handlePrevDay,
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

  if (booting)
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <Loading size="lg" text="Chargement de l'application..." />
      </div>
    )

  if (!user) return <Login />

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors duration-300">
      <Header
        user={user}
        theme={theme}
        onThemeToggle={handleThemeToggle}
        onAddProgram={() => {
          setEditing(null)
          setShowForm(true)
        }}
        onExportPDF={handleExportPDF}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onSaveCloud={handleSaveCloud}
        onSync={handleSync}
        onLogout={handleLogout}
        programsCount={programs.length}
      />

      <LegendBar
        filters={filters}
        onFiltersChange={handleFiltersChange}
        categories={legendCategories}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
      />

      <main className="container mx-auto px-4 py-8 space-y-6 animate-fade-in">
        {viewMode === "week" ? (
          <div className="animate-scale-in">
            <WeekAgendaModern
              programs={programs}
              weekDays={DAYS}
              startHour={START_HOUR}
              endHour={END_HOUR}
              visibleIds={visibleIds}
              conflicts={{ ids: conflicts.ids }}
              categoryStyles={categoryStyles}
            />
          </div>
        ) : viewMode === "day" ? (
          <div className="animate-scale-in">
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
        ) : (
          <div className="animate-scale-in">
            <Dashboard
              programs={programs}
              conflicts={conflicts}
              freeInfo={freeInfo}
            />
          </div>
        )}
      </main>

      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false)
          setEditing(null)
        }}
        title={editing ? "Modifier un programme" : "Ajouter un programme"}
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

      <footer className="mt-16 py-8 text-center text-sm text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
        <div className="container mx-auto px-4">
          <p>© {new Date().getFullYear()} Broadcast SN+ — Version 2.1</p>
          <p className="mt-1 text-xs">Interface modernisée avec React & Tailwind CSS</p>
          <div className="mt-3">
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
          },
          success: {
            iconTheme: {
              primary: '#F2B705',
              secondary: '#000',
            },
          },
        }}
      />
    </div>
  )
}

export default AppModern

