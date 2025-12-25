import React, { useEffect, useMemo, useState } from "react"
import DayView from "./DayView"
import WeekAgenda from "./WeekAgenda"
import ProgramForm from "./ProgramForm"
import CategoryManager from "./CategoryManager"
import Login from "./Login"
import Button from "./Button"
import LegendBar from "./LegendBar"
import { DAYS, START_HOUR, END_HOUR } from "./config"
import {
  saveProgramsToCloud,
  loadProgramsFromCloud,
  onGlobalGrilleChange,
  onAuthChange,
  logoutUser,
} from "./lib/firebase.js"
import { exportWeekToPdf } from "./lib/pdf.js"
import { loadCategories, savePrograms } from "./lib/storage.js"
import { detectConflicts, computeFreeTime } from "./lib/schedule.js"
import toast, { Toaster } from "react-hot-toast"

// -------------------------
// 🧩 Types harmonisés
// -------------------------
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

// Type permissif pour interop avec le code legacy qui peut omettre certaines propriétés
export type LegacyProgramApp = Partial<Program> & { id: string }

interface Filters {
  search: string
  type: string
  category: string
}

type ConflictSet = { ids: Set<string> }
type Conflicts = {
  total?: number
  ids?: Set<string>
  byDay: Record<string, ConflictSet | undefined>
}

type FreeDayInfo = {
  scheduledMinutes: number
  freeMinutes: number
  freeSlots?: string[]
}
type FreeInfo = Record<string, FreeDayInfo> & {
  totalScheduledMinutes?: number
  totalFreeMinutes?: number
}

type LegendCategory = { id: string; name: string; color?: string }

interface User {
  email?: string
  displayName?: string
}

// -------------------------
// 🧱 Composant principal
// -------------------------
const App: React.FC = () => {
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
  const [tab] = useState<"grille" | "categories">("grille")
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
  const [viewMode, setViewMode] = useState<"week" | "day">("week")
  const [selectedDay, setSelectedDay] = useState<string>(DAYS[0])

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

  // 📋 Catégories disponibles (noms)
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
  }

  const remove = (id: string) => {
    const next = programs.filter((x) => x.id !== id)
    setPrograms(next)
    saveProgramsToCloud(next)
    toast("🗑 Programme supprimé")
  }

  // ------------------------- UI -------------------------

  if (booting)
    return (
      <div className="h-screen flex items-center justify-center text-sky-500">
        Chargement…
      </div>
    )

  if (!user) return <Login />

  return (
    <div className="app-shell min-h-screen text-primary">
      {/* HEADER */}
      <header 
        className="fixed top-0 left-0 right-0 z-40 border-b backdrop-blur"
        style={{
          backgroundColor: 'var(--card-bg-solid)',
          borderColor: 'var(--border)',
          opacity: 0.95,
        }}
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center py-3 px-4">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL || '/'}logo.png`}
              alt="Logo"
              className="w-10 h-10 rounded-full border border-sky-500"
            />
            <div>
              <h1 className="text-xl font-semibold text-primary">
                Broadcast SN — Grille Partagée
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Session : {user?.email}
              </p>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button variant="primary" onClick={() => setShowForm(true)}>
              Ajouter
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                setTheme((t) => (t === "dark" ? "light" : "dark"))
              }
            >
              {theme === "dark" ? "☀️ Clair" : "🌙 Sombre"}
            </Button>
            <Button variant="sky" onClick={() => exportWeekToPdf(programs)}>
              PDF
            </Button>
            <Button
              variant="outline"
              onClick={() => saveProgramsToCloud(programs)}
            >
              Sauvegarder Cloud
            </Button>
            <Button
              variant="ghost"
              onClick={() => toast("📡 Synchro automatique activée")}
            >
              Synchro
            </Button>
            <Button variant="danger" onClick={() => logoutUser()}>
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <div className="h-[80px]" />

      <LegendBar
        filters={filters}
        onFiltersChange={handleFiltersChange}
        categories={legendCategories}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
      />

      <div className="h-[120px]" />

      <main className="max-w-7xl mx-auto p-4 space-y-6">
        {viewMode === "week" ? (
          <WeekAgenda
            programs={programs}
            weekDays={DAYS}
            startHour={START_HOUR}
            endHour={END_HOUR}
            visibleIds={visibleIds}
            conflicts={{ ids: conflicts.ids }}
            categoryStyles={categoryStyles}
          />
        ) : (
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
        )}

        {showForm && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 max-w-3xl w-full shadow-2xl">
              <div className="flex justify-between mb-4">
                <h2>{editing ? "Modifier" : "Ajouter"} un programme</h2>
                <Button
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Fermer
                </Button>
              </div>
              <ProgramForm
                editing={(editing ?? undefined) as any}
                onSave={upsert}
                onCancel={() => setShowForm(false)}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="text-center text-sm text-slate-500 dark:text-slate-400 py-6">
        © {new Date().getFullYear()} Broadcast SN+ — Version 2.1
      </footer>

      <Toaster position="bottom-right" />
    </div>
  )
}

export default App
