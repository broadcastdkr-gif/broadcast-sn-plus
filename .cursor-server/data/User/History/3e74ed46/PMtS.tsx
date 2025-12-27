/**
 * TabletRegieView - Mode régie légère pour tablette
 * Alternative au desktop pour petites régies
 */

import React, { useMemo, useState, useEffect } from 'react'
import { Radio, Clock, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'

interface Program {
  id: string
  title: string
  start: string
  end?: string
  category?: string
  typeDiffusion?: string
  type?: "LIVE" | "REPLAY" | "PAD" | "ADS" | "SPECIAL"
  description?: string
  days: string[]
}

interface TabletRegieViewProps {
  programs: Program[]
  currentDay: string
}

const TabletRegieView: React.FC<TabletRegieViewProps> = ({ programs, currentDay }) => {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Trouver programme ON AIR et suivant
  const { onAirProgram, nextProgram, upcomingPrograms, progress } = useMemo(() => {
    const now = currentTime
    const currentHour = now.getHours()
    const currentMin = now.getMinutes()
    const currentTimeMinutes = currentHour * 60 + currentMin

    // Filtrer programmes du jour
    const todayPrograms = programs.filter(p => {
      const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
      const todayIndex = now.getDay()
      const todayName = days[todayIndex]
      return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay)
    })

    let onAir: Program | null = null
    let next: Program | null = null
    const upcoming: Program[] = []
    let progressValue = 0

    const sorted = [...todayPrograms].sort((a, b) => {
      const [aH, aM] = a.start.split(':').map(Number)
      const [bH, bM] = b.start.split(':').map(Number)
      return (aH * 60 + aM) - (bH * 60 + bM)
    })

    for (const prog of sorted) {
      const [startH, startM] = prog.start.split(':').map(Number)
      const startMinutes = startH * 60 + startM
      const endMinutes = prog.end
        ? (() => {
            const [eH, eM] = prog.end.split(':').map(Number)
            return eH * 60 + eM
          })()
        : startMinutes + 60

      if (currentTimeMinutes >= startMinutes && currentTimeMinutes < endMinutes) {
        onAir = prog
        const duration = endMinutes - startMinutes
        const elapsed = currentTimeMinutes - startMinutes
        progressValue = Math.min(100, Math.max(0, (elapsed / duration) * 100))
      } else if (!next && startMinutes > currentTimeMinutes) {
        next = prog
      } else if (startMinutes > currentTimeMinutes) {
        upcoming.push(prog)
      }
    }

    return { onAirProgram: onAir, nextProgram: next, upcomingPrograms: upcoming, progress: progressValue }
  }, [programs, currentDay, currentTime])

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    return `${h}:${m}`
  }

  return (
    <div className="tablet-regie-view h-full">
      {/* ON AIR Section */}
      {onAirProgram && (
        <div className="tablet-regie-on-air">
          <div className="flex items-center gap-3 mb-4">
            <span className="mobile-on-air-badge">
              <Radio className="w-4 h-4" />
              ON AIR
            </span>
            <span className="tablet-time">
              {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
            </span>
          </div>
          <h1 className="tablet-title mb-2">{onAirProgram.title}</h1>
          {onAirProgram.description && (
            <p className="tablet-body text-slate-300 mb-4">{onAirProgram.description}</p>
          )}
          <div className="mobile-timeline mb-2">
            <div
              className="mobile-timeline-progress"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="tablet-small text-slate-400">
              {Math.round(progress)}% complété
            </span>
            {onAirProgram.category && (
              <span className="mobile-badge">{onAirProgram.category}</span>
            )}
          </div>
        </div>
      )}

      {/* Programme suivant */}
      {nextProgram && (
        <div className="mobile-program-card">
          <div className="flex items-center gap-2 mb-2">
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="tablet-body font-semibold text-slate-300">⏭ À Suivre</span>
          </div>
          <div className="tablet-time mb-1">
            {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
          </div>
          <h3 className="tablet-body font-medium">{nextProgram.title}</h3>
        </div>
      )}

      {/* Grille du jour */}
      <div className="flex-1 overflow-y-auto">
        <h2 className="tablet-body font-semibold mb-4 text-slate-300">Grille du Jour</h2>
        <div className="space-y-2">
          {upcomingPrograms.map((program) => (
            <div key={program.id} className="mobile-program-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="tablet-time mb-1">
                    {formatTime(program.start)}
                  </div>
                  <h4 className="tablet-body font-medium">{program.title}</h4>
                </div>
                {program.category && (
                  <span className="mobile-badge">{program.category}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default TabletRegieView

