/**
 * MobileTodayView - Écran "Aujourd'hui" mobile
 * Timeline verticale, ON AIR prioritaire, design broadcast
 */

import React, { useMemo, useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Program } from '../AppModernV3'
import MobileOnAirCard from './MobileOnAirCard'
import ProgramTimelineItem from './ProgramTimelineItem'
import axios from 'axios'
import { getApiBaseURL } from '../../lib/api'

interface MobileTodayViewProps {
  programs: Program[]
  currentDay: string
  onProgramTap?: (program: Program) => void
}

const MobileTodayView: React.FC<MobileTodayViewProps> = ({
  programs,
  currentDay,
  onProgramTap,
}) => {
  // Filtrer programmes du jour
  const todayPrograms = useMemo(() => {
    return programs.filter(p => {
      // Vérifier si le programme est prévu aujourd'hui
      const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
      const todayIndex = new Date().getDay()
      const todayName = days[todayIndex]
      return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay) || false
    })
  }, [programs, currentDay])

  // Trouver programme ON AIR et suivant
  const { onAirProgram, nextProgram, upcomingPrograms } = useMemo(() => {
    const now = new Date()
    const currentHour = now.getHours()
    const currentMin = now.getMinutes()
    const currentTimeMinutes = currentHour * 60 + currentMin

    let onAir: Program | null = null
    let next: Program | null = null
    const upcoming: Program[] = []

    // Trier par heure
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
        : startMinutes + (prog.duration || 60)

      // ON AIR
      if (currentTimeMinutes >= startMinutes && currentTimeMinutes < endMinutes) {
        onAir = prog
      }
      // Suivant
      else if (!next && startMinutes > currentTimeMinutes) {
        next = prog
      }
      // À venir
      else if (startMinutes > currentTimeMinutes) {
        upcoming.push(prog)
      }
    }

    return { onAirProgram: onAir, nextProgram: next, upcomingPrograms: upcoming }
  }, [todayPrograms])

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    return `${h}:${m}`
  }

  const getTypeLabel = (type?: string) => {
    if (!type) return 'PAD'
    const upper = type.toUpperCase()
    if (upper === 'LIVE' || upper === 'DIRECT') return 'Direct'
    if (upper === 'REPLAY' || upper === 'REDIFFUSION') return 'Replay'
    return type
  }

  return (
    <div className="flex flex-col h-full pb-20 safe-area-bottom">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-slate-900 dark:bg-slate-950 border-b border-slate-800 px-4 py-3 safe-area-top">
        <h1 className="mobile-title">📺 GrilleTV Pro</h1>
        <p className="mobile-small text-slate-400 mt-1">
          {currentDay} – {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto mobile-scroll px-4 py-4">
        {/* ON AIR Section */}
        {onAirProgram && (
          <div className="mb-6">
            <div className="mobile-program-card on-air mobile-on-air-pulse">
              <div className="flex items-center gap-2 mb-2">
                <span className="mobile-on-air-badge">
                  <Radio className="w-3 h-3" />
                  ON AIR
                </span>
              </div>
              <div className="mobile-time mb-1">
                {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
              </div>
              <h2 className="mobile-title mb-2">{onAirProgram.title}</h2>
              <div className="flex flex-wrap gap-2">
                {onAirProgram.category && (
                  <span className="mobile-badge">{onAirProgram.category}</span>
                )}
                <span className="mobile-badge">{getTypeLabel(onAirProgram.typeDiffusion || onAirProgram.type)}</span>
              </div>
            </div>
          </div>
        )}

        {/* À Suivre */}
        {nextProgram && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-slate-400" />
              <h3 className="mobile-body font-semibold text-slate-300">⏭ À Suivre</h3>
            </div>
            <div
              className="mobile-program-card"
              onClick={() => onProgramTap?.(nextProgram)}
            >
              <div className="mobile-time mb-1">
                {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
              </div>
              <h3 className="mobile-body font-semibold mb-2">{nextProgram.title}</h3>
              <div className="flex flex-wrap gap-2">
                {nextProgram.category && (
                  <span className="mobile-badge">{nextProgram.category}</span>
                )}
                <span className="mobile-badge">{getTypeLabel(nextProgram.typeDiffusion || nextProgram.type)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Programmes du Jour */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-slate-400" />
            <h3 className="mobile-body font-semibold text-slate-300">⏰ Programmes du Jour</h3>
          </div>
          <div className="space-y-2">
            {upcomingPrograms.map((program) => (
              <div
                key={program.id}
                className="mobile-program-card"
                onClick={() => onProgramTap?.(program)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="mobile-time mb-1">
                      {formatTime(program.start)}
                    </div>
                    <h4 className="mobile-body font-medium">{program.title}</h4>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {program.category && (
                      <span className="mobile-badge text-xs">{program.category}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MobileTodayView

