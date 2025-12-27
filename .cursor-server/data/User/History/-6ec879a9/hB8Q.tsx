/**
 * MobileTodayView - Écran "Aujourd'hui" mobile (CRITIQUE)
 * Équivalent fonctionnel de la vue semaine desktop
 * ON AIR prioritaire, timeline complète, badges statuts broadcast
 */

import React, { useMemo, useEffect, useState } from 'react'
import { Clock, Radio } from 'lucide-react'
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

// Configuration des statuts broadcast (identique au desktop)
const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PLANNED: { label: 'Planifié', color: '#94A3B8', bgColor: 'rgba(148, 163, 184, 0.1)' },
  CONFIRMED: { label: 'Confirmé', color: '#3B82F6', bgColor: 'rgba(59, 130, 246, 0.1)' },
  IN_PRODUCTION: { label: 'En prod', color: '#F59E0B', bgColor: 'rgba(245, 158, 11, 0.1)' },
  READY: { label: 'Prêt', color: '#10B981', bgColor: 'rgba(16, 185, 129, 0.1)' },
  ON_AIR: { label: 'ON AIR', color: '#C1121F', bgColor: 'rgba(193, 18, 31, 0.15)' },
  DONE: { label: 'Terminé', color: '#6B7280', bgColor: 'rgba(107, 114, 128, 0.1)' },
  CANCELED: { label: 'Annulé', color: '#DC2626', bgColor: 'rgba(220, 38, 38, 0.1)' },
  DELAYED: { label: 'En retard', color: '#F59E0B', bgColor: 'rgba(245, 158, 11, 0.1)' },
  OVERRUN: { label: 'Dépassement', color: '#EF4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
  SKIPPED: { label: 'Sauté', color: '#6B7280', bgColor: 'rgba(107, 114, 128, 0.1)' },
  MANUAL_OVERRIDE: { label: 'Override', color: '#8B5CF6', bgColor: 'rgba(139, 92, 246, 0.1)' },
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
        if (!token) {
          // Fallback sur programmes locaux
          const filtered = programs.filter(p => {
            const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
            const todayIndex = new Date().getDay()
            const todayName = days[todayIndex]
            return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay) || false
          })
          setTodayPrograms(filtered)
          return
        }

        const apiBase = getApiBaseURL()
        
        // Charger programme ON AIR
        try {
          const nowResponse = await axios.get(`${apiBase}/v3/broadcast/now`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (nowResponse.data?.program) {
            setOnAirProgram(nowResponse.data.program)
          }
        } catch (e) {
          // Ignorer si pas de programme ON AIR
        }

        // Charger programme suivant
        try {
          const nextResponse = await axios.get(`${apiBase}/v3/broadcast/next`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (nextResponse.data?.program) {
            setNextProgram(nextResponse.data.program)
          }
        } catch (e) {
          // Ignorer si pas de programme suivant
        }

        // Charger programmes du jour
        try {
          const todayResponse = await axios.get(`${apiBase}/v3/broadcast/today`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (todayResponse.data?.programs) {
            setTodayPrograms(todayResponse.data.programs)
          }
        } catch (e) {
          // Fallback sur programmes locaux
          const filtered = programs.filter(p => {
            const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
            const todayIndex = new Date().getDay()
            const todayName = days[todayIndex]
            return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay) || false
          })
          setTodayPrograms(filtered)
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

  // Obtenir le statut d'un programme
  const getStatusBadge = (program: Program) => {
    const status = program.opStatus || 'PLANNED'
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.PLANNED
    return config
  }

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom overflow-hidden"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header fixe */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-3 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-bold text-white">📺 GrilleTV Pro</h1>
          <span className="font-mono text-base font-bold text-white">
            {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm text-[#94A3B8]">
            {currentDay} – {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto px-4 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
        {/* CARD ON AIR - Toujours visible en haut, encadré rouge */}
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
        {nextProgram && !onAirProgram && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#94A3B8]" />
              <h3 className="text-sm font-semibold text-[#F1F5F9]">⏭ Prochain programme</h3>
            </div>
            <div
              className="p-4 rounded-lg cursor-pointer active:opacity-80 transition-opacity border-l-4"
              style={{ 
                backgroundColor: '#111827',
                borderColor: '#F59E0B',
              }}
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
                {nextProgram.opStatus && (
                  <span 
                    className="text-xs px-2 py-1 rounded font-semibold"
                    style={{ 
                      backgroundColor: getStatusBadge(nextProgram).bgColor,
                      color: getStatusBadge(nextProgram).color,
                    }}
                  >
                    {getStatusBadge(nextProgram).label}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LISTE PROGRAMMES DU JOUR - Timeline verticale complète */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-[#94A3B8]" />
            <h3 className="text-sm font-semibold text-[#F1F5F9]">📺 Programmes du jour</h3>
            <span className="text-xs text-[#94A3B8]">({sortedPrograms.length})</span>
          </div>
          <div className="space-y-1">
            {sortedPrograms.length === 0 ? (
              <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#111827' }}>
                <p className="text-sm text-[#94A3B8]">Aucun programme prévu pour aujourd'hui</p>
              </div>
            ) : (
              sortedPrograms.map((program) => {
                const isOnAir = onAirProgram?.id === program.id
                const isNext = nextProgram?.id === program.id && !isOnAir
                const statusBadge = getStatusBadge(program)
                
                return (
                  <div
                    key={program.id}
                    className="flex items-start gap-4 py-3 px-4 rounded-lg transition-colors border-l-4 cursor-pointer active:opacity-80"
                    style={{
                      backgroundColor: isOnAir ? 'rgba(193, 18, 31, 0.15)' : isNext ? 'rgba(245, 158, 11, 0.1)' : '#111827',
                      borderColor: isOnAir ? '#C1121F' : isNext ? '#F59E0B' : '#1F2A44',
                    }}
                    onClick={() => onProgramTap?.(program)}
                  >
                    {/* Heure à gauche - Monospace */}
                    <div className="flex-shrink-0 w-16">
                      <div className="font-mono text-sm font-bold text-white">
                        {formatTime(program.start)}
                      </div>
                      {program.end && (
                        <div className="font-mono text-xs text-[#94A3B8] mt-0.5">
                          {formatTime(program.end)}
                        </div>
                      )}
                    </div>

                    {/* Contenu à droite */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className={`font-semibold ${isOnAir ? 'text-white text-base' : 'text-[#F1F5F9] text-sm'}`}>
                          {program.title}
                        </h3>
                        {isOnAir && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold" style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}>
                            <Radio className="w-3 h-3" />
                            ON
                          </span>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        {program.category && (
                          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                            {program.category}
                          </span>
                        )}
                        <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                          {getTypeLabel(program.typeDiffusion || program.type)}
                        </span>
                        {program.opStatus && program.opStatus !== 'PLANNED' && (
                          <span 
                            className="text-xs px-2 py-0.5 rounded font-semibold"
                            style={{ 
                              backgroundColor: statusBadge.bgColor,
                              color: statusBadge.color,
                            }}
                          >
                            {statusBadge.label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MobileTodayView
