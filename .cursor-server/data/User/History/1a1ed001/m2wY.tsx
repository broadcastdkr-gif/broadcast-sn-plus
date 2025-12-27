/**
 * MobileOnAirView - Vue dédiée ON AIR mobile
 * Écran clé pour régie mobile, lecture pure
 */

import React, { useEffect, useState, useMemo } from 'react'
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
}

interface MobileOnAirViewProps {
  programs: Program[]
  currentDay: string
}

const MobileOnAirView: React.FC<MobileOnAirViewProps> = ({ programs, currentDay }) => {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Trouver programme ON AIR et suivant
  const { onAirProgram, nextProgram, progress } = useMemo(() => {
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
        const remaining = endMinutes - currentTimeMinutes
        break
      } else if (!next && startMinutes > currentTimeMinutes) {
        next = prog
      }
    }

    return { onAirProgram: onAir, nextProgram: next, progress: progressValue }
  }, [programs, currentDay, currentTime])

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    return `${h}:${m}`
  }

  const getRemainingTime = () => {
    if (!onAirProgram) return null
    const now = currentTime
    const [startH, startM] = onAirProgram.start.split(':').map(Number)
    const endMinutes = onAirProgram.end
      ? (() => {
          const [eH, eM] = onAirProgram.end!.split(':').map(Number)
          return eH * 60 + eM
        })()
      : startH * 60 + startM + 60
    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    const remaining = endMinutes - currentMinutes
    if (remaining <= 0) return null
    const hours = Math.floor(remaining / 60)
    const minutes = remaining % 60
    if (hours > 0) return `${hours}h ${minutes}min`
    return `${minutes} min`
  }

  if (!onAirProgram) {
    return (
      <div className="flex flex-col items-center justify-center h-full pb-20 px-4">
        <Radio className="w-16 h-16 text-slate-500 mb-4" />
        <h2 className="mobile-title text-center mb-2">Aucun programme ON AIR</h2>
        <p className="mobile-body text-slate-400 text-center">
          Aucun programme n'est actuellement en diffusion
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full pb-20 safe-area-bottom">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-slate-900 dark:bg-slate-950 border-b border-slate-800 px-4 py-4 safe-area-top">
        <div className="flex items-center gap-2 mb-2">
          <span className="mobile-on-air-badge">
            <Radio className="w-4 h-4" />
            EN DIRECT
          </span>
        </div>
        <div className="mobile-time">
          {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
        </div>
      </div>

      {/* Contenu principal */}
      <div className="flex-1 flex flex-col justify-center px-4 py-8">
        {/* Programme ON AIR */}
        <div className="mobile-program-card on-air mobile-on-air-pulse mb-8">
          <h1 className="mobile-title mb-4 text-2xl">{onAirProgram.title}</h1>
          {onAirProgram.description && (
            <p className="mobile-body text-slate-300 mb-4">{onAirProgram.description}</p>
          )}
          {onAirProgram.category && (
            <span className="mobile-badge">{onAirProgram.category}</span>
          )}
        </div>

        {/* Timeline */}
        <div className="mb-8">
          <div className="mobile-timeline">
            <div
              className="mobile-timeline-progress"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="mobile-small text-slate-400">
              {Math.round(progress)}%
            </span>
            {getRemainingTime() && (
              <span className="mobile-small text-slate-400">
                Temps restant : {getRemainingTime()}
              </span>
            )}
          </div>
        </div>

        {/* Programme suivant */}
        {nextProgram && (
          <div className="mobile-program-card">
            <div className="flex items-center gap-2 mb-2">
              <ChevronRight className="w-4 h-4 text-slate-400" />
              <span className="mobile-body font-semibold text-slate-300">⏭ À Suivre</span>
            </div>
            <div className="mobile-time mb-1">
              {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
            </div>
            <h3 className="mobile-body font-medium">{nextProgram.title}</h3>
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileOnAirView

