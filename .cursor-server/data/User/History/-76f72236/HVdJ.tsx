import React from 'react'
import { Card, Badge } from './ui'
import { Clock, Calendar, AlertTriangle, TrendingUp, BarChart3 } from 'lucide-react'
import { cn } from '../lib/utils'

interface Program {
  id: string
  title: string
  category: string
  typeDiffusion?: string
  start: string
  end: string
  duration: number
  days: string[]
}

interface DashboardProps {
  programs: Program[]
  conflicts: { ids?: Set<string> }
  freeInfo: Record<string, { scheduledMinutes: number; freeMinutes: number }>
}

const Dashboard: React.FC<DashboardProps> = ({ programs, conflicts, freeInfo }) => {
  // Calculs statistiques
  const totalPrograms = programs.length
  const conflictCount = conflicts.ids?.size || 0
  const totalScheduledMinutes = Object.values(freeInfo).reduce(
    (sum, day) => sum + (day.scheduledMinutes || 0),
    0
  )
  const totalFreeMinutes = Object.values(freeInfo).reduce(
    (sum, day) => sum + (day.freeMinutes || 0),
    0
  )
  const totalMinutes = totalScheduledMinutes + totalFreeMinutes
  const occupancyRate = totalMinutes > 0 ? (totalScheduledMinutes / totalMinutes) * 100 : 0

  // Statistiques par catégorie
  const categoryStats = programs.reduce((acc, program) => {
    const cat = program.category || 'Autre'
    acc[cat] = (acc[cat] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Statistiques par type
  const typeStats = programs.reduce((acc, program) => {
    const type = program.typeDiffusion || 'Autre'
    acc[type] = (acc[type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Top catégories
  const topCategories = Object.entries(categoryStats)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)

  // Statistiques par jour
  const dayStats = programs.reduce((acc, program) => {
    const days = Array.isArray(program.days) ? program.days : []
    days.forEach((day) => {
      acc[day] = (acc[day] || 0) + 1
    })
    return acc
  }, {} as Record<string, number>)

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h${mins > 0 ? mins : ''}`
    }
    return `${mins}min`
  }

  return (
    <div className="space-y-6 animate-fade-in" style={{ color: 'var(--card-text)' }}>
      {/* Cartes statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Total Programmes</p>
              <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalPrograms}</p>
            </div>
            <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
              <Calendar className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </Card>

        <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Temps Programmé</p>
              <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {formatDuration(totalScheduledMinutes)}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </Card>

        <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Taux d'Occupation</p>
              <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {occupancyRate.toFixed(1)}%
              </p>
            </div>
            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="mt-3 w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(occupancyRate, 100)}%` }}
            />
          </div>
        </Card>

        <Card
          variant="elevated"
          className={cn(
            'p-6',
            conflictCount > 0 && 'ring-2 ring-red-500/20 bg-red-50/50 dark:bg-red-950/20'
          )}
          style={{ color: 'var(--card-text)' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Conflits</p>
              <p
                className="text-3xl font-bold"
                style={{ 
                  color: conflictCount > 0 
                    ? '#dc2626' 
                    : 'var(--text-primary)' 
                }}
              >
                {conflictCount}
              </p>
            </div>
            <div
              className={cn(
                'p-3 rounded-xl',
                conflictCount > 0
                  ? 'bg-red-100 dark:bg-red-900/30'
                  : 'bg-slate-100 dark:bg-slate-800'
              )}
            >
              <AlertTriangle
                className={cn(
                  'w-6 h-6',
                  conflictCount > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Graphiques et détails */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top catégories */}
        <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Top Catégories
            </h3>
          </div>
          <div className="space-y-3">
            {topCategories.length > 0 ? (
              topCategories.map(([category, count]) => {
                const percentage = (count / totalPrograms) * 100
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                        {category}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {count} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-amber-600 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Aucune catégorie</p>
            )}
          </div>
        </Card>

        {/* Répartition par type */}
        <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Types de Diffusion
            </h3>
          </div>
          <div className="space-y-2">
            {Object.entries(typeStats).length > 0 ? (
              Object.entries(typeStats)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div
                    key={type}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                    style={{ backgroundColor: 'var(--surface)' }}
                  >
                    <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {type}
                    </span>
                    <Badge variant="info" size="sm">
                      {count}
                    </Badge>
                  </div>
                ))
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Aucun type</p>
            )}
          </div>
        </Card>
      </div>

      {/* Répartition par jour */}
      <Card variant="elevated" className="p-6" style={{ color: 'var(--card-text)' }}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Répartition par Jour
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map(
            (day) => {
              const count = dayStats[day] || 0
              return (
                <div
                  key={day}
                  className="p-4 rounded-xl border"
                  style={{ 
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--card-border)'
                  }}
                >
                  <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>{day}</p>
                  <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{count}</p>
                </div>
              )
            }
          )}
        </div>
      </Card>
    </div>
  )
}

export default Dashboard

