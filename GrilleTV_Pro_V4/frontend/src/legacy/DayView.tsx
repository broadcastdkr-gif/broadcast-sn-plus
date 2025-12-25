import React, { useEffect, useMemo, useState } from 'react'
import { toMinutes, formatDuration } from './lib/time'
import { loadCategories } from './lib/storage'
import { buildCategoryTheme, deriveTypeColor, rgbArrayToCss } from './lib/colorPalette'

// ----------------------
// Types
// ----------------------
interface Program {
  id: string
  title: string
  start: string
  end: string
  duration?: number
  category: string
  typeDiffusion?: string
  description?: string
  days: string[]
}

interface ThemeData {
  color?: number[]
  vars?: Record<string, string>
  chipStyle?: React.CSSProperties
}

interface FreeInfo {
  scheduledMinutes?: number
  freeMinutes?: number
  freeSlots?: string[]
}

interface ConflictInfo {
  ids?: Set<string> | string[]
}

interface CategoryStyles {
  [key: string]: any
}

interface DailyProgramCardProps {
  program: Program
  theme: ThemeData
  onEdit: (program: Program) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  isConflict: boolean
}

// ----------------------
// 🎬 Carte programme
// ----------------------
const DailyProgramCard: React.FC<DailyProgramCardProps> = ({
  program,
  theme,
  onEdit,
  onDelete,
  onDuplicate,
  isConflict,
}) => {
  const start = program.start || '00:00'
  const end = program.end || start
  const duration = Math.max(0, toMinutes(end) - toMinutes(start))
  const styleVars: Record<string, string> = { ...(theme.vars || {}) }

  if (isConflict) {
    styleVars['--program-border'] = 'rgba(248,113,113,0.55)'
    styleVars['--program-background'] = 'linear-gradient(155deg, rgba(254,226,226,0.92), #fff)'
    styleVars['--program-shadow'] = '0 0 0 1px rgba(248,113,113,0.18), 0 18px 36px -24px rgba(248,113,113,0.32)'
    styleVars['--program-accent'] = 'rgba(248,113,113,1)'
  }

  const typeColor = deriveTypeColor(program.typeDiffusion || 'Autre')
  const typeChipStyle = {
    background: rgbArrayToCss(typeColor, 0.2),
    borderColor: rgbArrayToCss(typeColor, 0.4),
    color: rgbArrayToCss(typeColor, 0.95),
  }

  return (
    <div
      className={`program-card flex flex-col gap-2 rounded-2xl border p-4 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg ${
        isConflict ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white dark:bg-slate-900/70'
      }`}
      style={styleVars}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold" style={{ color: 'var(--program-accent)' }}>
            {program.title}
          </div>
          <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {program.description || '—'}
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-col items-end">
          <span>{program.start}</span>
          <span>{program.end}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] mt-2">
        <span className="chip font-medium" style={theme.chipStyle}>
          {program.category || 'Sans catégorie'}
        </span>
        <span className="chip font-medium" style={typeChipStyle}>
          {program.typeDiffusion || 'Autre'}
        </span>
        <span className="chip font-medium" style={theme.chipStyle}>
          {formatDuration(duration)}
        </span>
      </div>

      {isConflict && (
        <div className="text-xs text-red-500 mt-1">
          ⚠️ Chevauchement détecté — vérifie ce créneau.
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs w-full mt-3">
        <button className="btn btn-sm btn-outline" onClick={() => onEdit(program)}>
          Modifier
        </button>
        <button className="btn btn-sm btn-amber" onClick={() => onDuplicate(program.id)}>
          Dupliquer
        </button>
        <button className="btn btn-sm btn-danger" onClick={() => onDelete(program.id)}>
          Supprimer
        </button>
      </div>
    </div>
  )
}

// ----------------------
// 🌞 Composant principal
// ----------------------
const DayView: React.FC<{
  day: string
  programs: Program[]
  onEdit: (program: Program) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  visibleIds: Set<string> | string[]
  freeInfo?: FreeInfo
  conflicts?: ConflictInfo
  categoryStyles?: CategoryStyles
}> = ({ day, programs, onEdit, onDelete, onDuplicate, visibleIds, freeInfo, conflicts, categoryStyles }) => {
  const visibleSet = visibleIds instanceof Set ? visibleIds : new Set(visibleIds || programs.map((p) => p.id))
  const [styles, setStyles] = useState<CategoryStyles>(() => categoryStyles || loadCategories())

  useEffect(() => {
    if (categoryStyles) {
      setStyles(categoryStyles)
      return
    }
    const refresh = () => setStyles(loadCategories())
    window.addEventListener('grille:categories-updated', refresh)
    return () => window.removeEventListener('grille:categories-updated', refresh)
  }, [categoryStyles])

  const list = useMemo(
    () =>
      programs
        .filter((p) => Array.isArray(p.days) && p.days.includes(day) && visibleSet.has(p.id))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [programs, day, visibleSet]
  )

  const summary = useMemo(() => ({
    scheduled: freeInfo?.scheduledMinutes || 0,
    free: freeInfo?.freeMinutes || 0,
    slots: freeInfo?.freeSlots || [],
  }), [freeInfo])

  const conflictSet = useMemo(() => {
    if (conflicts?.ids instanceof Set) return conflicts.ids
    if (Array.isArray(conflicts?.ids)) return new Set(conflicts.ids)
    return new Set<string>()
  }, [conflicts])

  return (
    <div className="space-y-4">
      {/* --- Résumé du jour --- */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{day}</h3>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {list.length} programme{list.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 mt-2 text-xs">
          <p className="text-slate-700 dark:text-slate-200">
            Temps programmé : <span className="font-bold text-blue-700 dark:text-blue-400">{formatDuration(summary.scheduled)}</span>
          </p>
          <p className="text-slate-700 dark:text-slate-200">
            Temps libre : <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatDuration(summary.free)}</span>
          </p>
        </div>
        {summary.slots.length ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {summary.slots.map(slot => (
              <span 
                key={slot} 
                className="gap-chip"
                style={{
                  background: 'rgba(34, 197, 94, 0.15)',
                  borderColor: 'rgba(34, 197, 94, 0.4)',
                  color: 'rgb(22, 163, 74)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: '1px solid',
                }}
              >
                {slot}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-xs text-red-500 mt-1">Journée complète — aucun créneau libre</div>
        )}
      </div>

      {/* --- Liste programmes --- */}
      {list.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
          Aucun programme pour cette journée.
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(program => {
            const theme = buildCategoryTheme(program.category, styles?.[program.category])
            return (
              <DailyProgramCard
                key={program.id}
                program={program}
                theme={theme}
                onEdit={onEdit}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
                isConflict={conflictSet.has(program.id)}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DayView