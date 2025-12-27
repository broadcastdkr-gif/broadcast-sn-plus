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
  const [currentTime, setCurrentTime] = useState(new Date())
  const [onAirProgram, setOnAirProgram] = useState<Program | null>(null)
  const [nextProgram, setNextProgram] = useState<Program | null>(null)
  const [todayPrograms, setTodayPrograms] = useState<Program[]>([])

  // Mise à jour de l'heure chaque seconde
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Charger les données depuis l'API broadcast
  useEffect(() => {
    const loadBroadcastData = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) return

        const apiBase = getApiBaseURL()
        
        // Charger programme ON AIR
        const nowResponse = await axios.get(`${apiBase}/v3/broadcast/now`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (nowResponse.data?.program) {
          setOnAirProgram(nowResponse.data.program)
        }

        // Charger programme suivant
        const nextResponse = await axios.get(`${apiBase}/v3/broadcast/next`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (nextResponse.data?.program) {
          setNextProgram(nextResponse.data.program)
        }

        // Charger programmes du jour
        const todayResponse = await axios.get(`${apiBase}/v3/broadcast/today`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (todayResponse.data?.programs) {
          setTodayPrograms(todayResponse.data.programs)
        }
      } catch (error) {
        console.error('Erreur chargement broadcast:', error)
        // Fallback sur les programmes locaux
        const filtered = programs.filter(p => {
          const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
          const todayIndex = new Date().getDay()
          const todayName = days[todayIndex]
          return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay) || false
        })
        setTodayPrograms(filtered)
      }
    }

    loadBroadcastData()
    // Rafraîchir toutes les minutes
    const interval = setInterval(loadBroadcastData, 60000)
    return () => clearInterval(interval)
  }, [programs, currentDay])

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    return `${h}:${m}`
  }

  const getTypeLabel = (type?: string) => {
    if (!type) return 'PAD'
    const upper = type.toUpperCase()
    if (upper === 'LIVE' || upper === 'DIRECT') return 'Direct'
    if (upper === 'REPLAY' || upper === 'REDIFFUSION') return 'Replay'
    if (upper === 'ADS' || upper === 'COMMERCIAL') return 'Commercial'
    if (upper === 'SPECIAL') return 'Spécial'
    return type
  }

  // Trier les programmes par heure
  const sortedPrograms = useMemo(() => {
    return [...todayPrograms].sort((a, b) => {
      const [aH, aM] = a.start.split(':').map(Number)
      const [bH, bM] = b.start.split(':').map(Number)
      return (aH * 60 + aM) - (bH * 60 + bM)
    })
  }, [todayPrograms])

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom overflow-hidden"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-3 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <h1 className="text-lg font-bold text-white mb-1">📺 GrilleTV Pro</h1>
        <div className="flex items-center gap-2">
          <p className="text-sm text-[#94A3B8]">
            {currentDay} – {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          </p>
          <span className="font-mono text-sm text-[#94A3B8]">
            {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {/* CARD ON AIR - Toujours visible en haut */}
        {onAirProgram && (
          <div className="mb-6">
            <MobileOnAirCard
              title={onAirProgram.title}
              startTime={formatTime(onAirProgram.start)}
              endTime={onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
              category={onAirProgram.category}
              type={getTypeLabel(onAirProgram.typeDiffusion || onAirProgram.type)}
            />
          </div>
        )}

        {/* CARD À SUIVRE */}
        {nextProgram && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#94A3B8]" />
              <h3 className="text-sm font-semibold text-[#F1F5F9]">⏭ Prochain programme</h3>
            </div>
            <div
              className="p-4 rounded-lg cursor-pointer active:opacity-80 transition-opacity"
              style={{ backgroundColor: '#111827' }}
              onClick={() => onProgramTap?.(nextProgram)}
            >
              <div className="font-mono text-sm font-bold text-white mb-1">
                {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{nextProgram.title}</h3>
              <div className="flex flex-wrap gap-2">
                {nextProgram.category && (
                  <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                    {nextProgram.category}
                  </span>
                )}
                <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                  {getTypeLabel(nextProgram.typeDiffusion || nextProgram.type)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* LISTE PROGRAMMES DU JOUR - Timeline verticale */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-[#94A3B8]" />
            <h3 className="text-sm font-semibold text-[#F1F5F9]">📺 Programmes du jour</h3>
          </div>
          <div className="space-y-1">
            {sortedPrograms.map((program) => {
              const isOnAir = onAirProgram?.id === program.id
              const isNext = nextProgram?.id === program.id
              
              return (
                <ProgramTimelineItem
                  key={program.id}
                  startTime={formatTime(program.start)}
                  endTime={program.end ? formatTime(program.end) : undefined}
                  title={program.title}
                  category={program.category}
                  type={getTypeLabel(program.typeDiffusion || program.type)}
                  isOnAir={isOnAir}
                  isNext={isNext && !isOnAir}
                  onClick={() => onProgramTap?.(program)}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MobileTodayView

