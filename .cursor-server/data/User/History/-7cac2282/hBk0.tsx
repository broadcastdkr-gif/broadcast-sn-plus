/**
 * MobileWeekView - Vue semaine mobile avec swipe horizontal
 * Un jour à la fois, swipe pour changer de jour
 */

import React, { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Program } from '../AppModernV3'

interface MobileWeekViewProps {
  programs: Program[]
  onProgramTap?: (program: Program) => void
}

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']

const MobileWeekView: React.FC<MobileWeekViewProps> = ({ programs, onProgramTap }) => {
  const [currentDayIndex, setCurrentDayIndex] = useState(() => {
    const today = new Date().getDay()
    return today
  })

  const currentDayName = DAYS[currentDayIndex]

  // Programmes du jour sélectionné
  const dayPrograms = useMemo(() => {
    return programs
      .filter(p => p.days?.includes(currentDayName))
      .sort((a, b) => {
        const [aH, aM] = a.start.split(':').map(Number)
        const [bH, bM] = b.start.split(':').map(Number)
        return (aH * 60 + aM) - (bH * 60 + bM)
      })
  }, [programs, currentDayName])

  // Programme ON AIR du jour
  const onAirProgram = useMemo(() => {
    const now = new Date()
    const currentHour = now.getHours()
    const currentMin = now.getMinutes()
    const currentTimeMinutes = currentHour * 60 + currentMin

    for (const prog of dayPrograms) {
      const [startH, startM] = prog.start.split(':').map(Number)
      const startMinutes = startH * 60 + startM
      const endMinutes = prog.end
        ? (() => {
            const [eH, eM] = prog.end.split(':').map(Number)
            return eH * 60 + eM
          })()
        : startMinutes + 60

      if (currentTimeMinutes >= startMinutes && currentTimeMinutes < endMinutes) {
        return prog
      }
    }
    return null
  }, [dayPrograms])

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

  const getBadge = (program: Program) => {
    if (onAirProgram?.id === program.id) return '🔴 ON AIR'
    // Vous pouvez ajouter d'autres badges ici (🌙 Ramadan, ⭐ Événement, 💰 Sponsorisé)
    return null
  }

  const goToPreviousDay = () => {
    setCurrentDayIndex(prev => (prev === 0 ? 6 : prev - 1))
  }

  const goToNextDay = () => {
    setCurrentDayIndex(prev => (prev === 6 ? 0 : prev + 1))
  }

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header avec navigation */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-3 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <div className="flex items-center justify-between">
          <button
            onClick={goToPreviousDay}
            className="p-2 rounded-lg active:opacity-70 transition-opacity"
            style={{ color: '#94A3B8' }}
            aria-label="Jour précédent"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 text-center">
            <h1 className="text-lg font-bold text-white">{currentDayName}</h1>
            <p className="text-sm text-[#94A3B8]">
              {dayPrograms.length} programme{dayPrograms.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={goToNextDay}
            className="p-2 rounded-lg active:opacity-70 transition-opacity"
            style={{ color: '#94A3B8' }}
            aria-label="Jour suivant"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Liste des programmes */}
      <div className="flex-1 overflow-y-auto mobile-scroll px-4 py-4">
        {dayPrograms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="mobile-body text-slate-400 text-center">
              Aucun programme prévu pour {currentDayName}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {dayPrograms.map((program) => {
              const badge = getBadge(program)
              const isOnAir = onAirProgram?.id === program.id

              return (
                <div
                  key={program.id}
                  className={cn(
                    'mobile-program-card',
                    isOnAir && 'on-air mobile-on-air-pulse'
                  )}
                  onClick={() => onProgramTap?.(program)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="mobile-time">
                          {formatTime(program.start)}
                        </span>
                        {badge && (
                          <span className="mobile-badge text-xs">
                            {badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mobile-body font-medium mb-2">{program.title}</h3>
                      <div className="flex flex-wrap gap-2">
                        {program.category && (
                          <span className="mobile-badge text-xs">{program.category}</span>
                        )}
                        <span className="mobile-badge text-xs">
                          {getTypeLabel(program.typeDiffusion || program.type)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileWeekView

