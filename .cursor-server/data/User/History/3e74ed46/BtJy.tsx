/**
 * TabletRegieView - Mode régie légère pour tablette
 * Alternative au desktop pour petites régies
 * ON AIR + Suivant + Grille du jour
 */

import React, { useMemo, useState, useEffect } from 'react'
import { Radio, Clock, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Program } from '../AppModernV3'
import axios from 'axios'
import { getApiBaseURL } from '../../lib/api'

interface TabletRegieViewProps {
  programs: Program[]
  currentDay: string
}

const TabletRegieView: React.FC<TabletRegieViewProps> = ({ programs, currentDay }) => {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [onAirProgram, setOnAirProgram] = useState<Program | null>(null)
  const [nextProgram, setNextProgram] = useState<Program | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Charger depuis API broadcast
  useEffect(() => {
    const loadBroadcastData = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) return

        const apiBase = getApiBaseURL()
        
        try {
          const nowResponse = await axios.get(`${apiBase}/v3/broadcast/now`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (nowResponse.data?.program) {
            setOnAirProgram(nowResponse.data.program)
          } else {
            setOnAirProgram(null)
          }
        } catch (e) {
          setOnAirProgram(null)
        }

        try {
          const nextResponse = await axios.get(`${apiBase}/v3/broadcast/next`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (nextResponse.data?.program) {
            setNextProgram(nextResponse.data.program)
          } else {
            setNextProgram(null)
          }
        } catch (e) {
          setNextProgram(null)
        }
      } catch (error) {
        console.error('Erreur chargement broadcast:', error)
      }
    }

    loadBroadcastData()
    const interval = setInterval(loadBroadcastData, 30000)
    return () => clearInterval(interval)
  }, [])

  // Calculer progression
  useEffect(() => {
    if (!onAirProgram) {
      setProgress(0)
      return
    }

    const now = currentTime
    const [startH, startM] = onAirProgram.start.split(':').map(Number)
    const startMinutes = startH * 60 + startM
    const endMinutes = onAirProgram.end
      ? (() => {
          const [eH, eM] = onAirProgram.end!.split(':').map(Number)
          return eH * 60 + eM
        })()
      : startMinutes + 60

    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    const duration = endMinutes - startMinutes
    const elapsed = currentMinutes - startMinutes
    const progressValue = Math.min(100, Math.max(0, (elapsed / duration) * 100))
    setProgress(progressValue)
  }, [onAirProgram, currentTime])

  // Programmes du jour (hors ON AIR et suivant)
  const upcomingPrograms = useMemo(() => {
    const todayPrograms = programs.filter(p => {
      const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
      const todayIndex = new Date().getDay()
      const todayName = days[todayIndex]
      return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay)
    })

    return todayPrograms
      .filter(p => {
        if (onAirProgram && p.id === onAirProgram.id) return false
        if (nextProgram && p.id === nextProgram.id) return false
        return true
      })
      .sort((a, b) => {
        const [aH, aM] = a.start.split(':').map(Number)
        const [bH, bM] = b.start.split(':').map(Number)
        return (aH * 60 + aM) - (bH * 60 + bM)
      })
  }, [programs, currentDay, onAirProgram, nextProgram])

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    return `${h}:${m}`
  }

  return (
    <div className="h-full flex flex-col gap-6 p-6">
      {/* ON AIR Section */}
      {onAirProgram ? (
        <div 
          className="p-6 rounded-xl border-2"
          style={{
            backgroundColor: 'rgba(193, 18, 31, 0.15)',
            borderColor: '#C1121F',
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span 
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold text-sm uppercase"
              style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}
            >
              <Radio className="w-4 h-4" />
              ON AIR
            </span>
            <span className="tablet-time font-bold text-white">
              {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
            </span>
          </div>
          <h1 className="tablet-title mb-3 text-white">{onAirProgram.title}</h1>
          {onAirProgram.description && (
            <p className="tablet-body text-slate-300 mb-4">{onAirProgram.description}</p>
          )}
          <div 
            className="h-3 rounded-full overflow-hidden mb-2"
            style={{ backgroundColor: '#1F2A44' }}
          >
            <div
              className="h-full transition-all duration-1000"
              style={{ 
                width: `${progress}%`,
                backgroundColor: '#C1121F',
              }}
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="tablet-small text-slate-400">
              {Math.round(progress)}% complété
            </span>
            {onAirProgram.category && (
              <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                {onAirProgram.category}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-xl text-center" style={{ backgroundColor: '#111827' }}>
          <Radio className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
          <p className="tablet-small text-[#94A3B8]">Aucun programme ON AIR</p>
        </div>
      )}

      {/* Programme suivant */}
      {nextProgram && (
        <div 
          className="p-4 rounded-lg"
          style={{ backgroundColor: '#111827' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="tablet-body font-semibold text-slate-300">⏭ À Suivre</span>
          </div>
          <div className="tablet-time mb-1 text-white">
            {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
          </div>
          <h3 className="tablet-body font-medium text-white">{nextProgram.title}</h3>
          {nextProgram.category && (
            <div className="mt-2">
              <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                {nextProgram.category}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Grille du jour */}
      <div className="flex-1 overflow-y-auto">
        <h2 className="tablet-body font-semibold mb-4 text-slate-300">Grille du Jour</h2>
        <div className="space-y-2">
          {upcomingPrograms.length === 0 ? (
            <p className="tablet-small text-[#94A3B8] text-center py-4">
              Aucun autre programme prévu
            </p>
          ) : (
            upcomingPrograms.map((program) => (
              <div 
                key={program.id} 
                className="p-3 rounded-lg"
                style={{ backgroundColor: '#111827' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="tablet-time mb-1 text-white">
                      {formatTime(program.start)}
                    </div>
                    <h4 className="tablet-body font-medium text-white">{program.title}</h4>
                  </div>
                  {program.category && (
                    <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                      {program.category}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default TabletRegieView
