/**
 * MobileOnAirView - Vue dédiée ON AIR mobile (ÉCRAN CRITIQUE)
 * Lisible à 2 mètres, aucun bouton dangereux, design broadcast
 */

import React, { useEffect, useState, useMemo } from 'react'
import { Radio, Clock } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Program } from '../AppModernV3'
import axios from 'axios'
import { getApiBaseURL } from '../../lib/api'

interface MobileOnAirViewProps {
  programs: Program[]
  currentDay: string
}

const MobileOnAirView: React.FC<MobileOnAirViewProps> = ({ programs, currentDay }) => {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [onAirProgram, setOnAirProgram] = useState<Program | null>(null)
  const [nextProgram, setNextProgram] = useState<Program | null>(null)
  const [progress, setProgress] = useState(0)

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
      } catch (error) {
        console.error('Erreur chargement broadcast:', error)
      }
    }

    loadBroadcastData()
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(loadBroadcastData, 30000)
    return () => clearInterval(interval)
  }, [])

  // Calculer la progression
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

