/**
 * MobileOnAirView - Vue dédiée ON AIR mobile (ÉCRAN CRITIQUE)
 * Lisible à 2 mètres, aucun bouton dangereux, design broadcast
 */

import React, { useEffect, useState, useMemo } from 'react'
import { Radio, Clock } from 'lucide-react'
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

  const getTypeLabel = (type?: string) => {
    if (!type) return 'PAD'
    const upper = type.toUpperCase()
    if (upper === 'LIVE' || upper === 'DIRECT') return 'Direct'
    if (upper === 'REPLAY' || upper === 'REDIFFUSION') return 'Replay'
    if (upper === 'ADS' || upper === 'COMMERCIAL') return 'Commercial'
    if (upper === 'SPECIAL') return 'Spécial'
    return type
  }

  if (!onAirProgram) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-full pb-20 px-4"
        style={{ backgroundColor: '#0B1220' }}
      >
        <Radio className="w-16 h-16 text-[#94A3B8] mb-4" />
        <h2 className="text-2xl font-bold text-white text-center mb-2">Aucun programme ON AIR</h2>
        <p className="text-base text-[#94A3B8] text-center">
          Aucun programme n'est actuellement en diffusion
        </p>
      </div>
    )
  }

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header - EN DIRECT */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-4 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <div className="flex items-center gap-2 mb-2">
          <span 
            className="inline-flex items-center gap-2 px-3 py-1 rounded font-bold text-sm uppercase tracking-wider"
            style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}
          >
            <Radio className="w-4 h-4" />
            EN DIRECT
          </span>
        </div>
        <div className="font-mono text-lg font-bold text-white">
          {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
        </div>
      </div>

      {/* Contenu principal - Centré verticalement */}
      <div className="flex-1 flex flex-col justify-center px-4 py-8">
        {/* Programme ON AIR - Design critique */}
        <div 
          className="mb-8 p-6 rounded-xl border-4 border-white shadow-lg"
          style={{
            backgroundColor: '#C1121F',
            color: '#FFFFFF',
            boxShadow: '0 0 30px rgba(193, 18, 31, 0.6)',
          }}
        >
          <h1 className="text-3xl font-bold mb-4 leading-tight">{onAirProgram.title}</h1>
          {onAirProgram.category && (
            <div className="mb-2">
              <span className="inline-block px-3 py-1 rounded text-sm font-semibold" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
                {onAirProgram.category}
              </span>
            </div>
          )}
          <div className="text-lg font-semibold">
            {getTypeLabel(onAirProgram.typeDiffusion || onAirProgram.type)}
          </div>
        </div>

        {/* Barre de progression */}
        <div className="mb-8">
          <div 
            className="h-4 rounded-full overflow-hidden mb-2"
            style={{ backgroundColor: '#1F2A44' }}
          >
            <div
              className="h-full transition-all duration-1000"
              style={{ 
                width: `${progress}%`,
                backgroundColor: '#C1121F',
                boxShadow: '0 0 10px rgba(193, 18, 31, 0.5)',
              }}
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="font-mono text-sm font-bold text-white">
              {Math.round(progress)}%
            </span>
            {getRemainingTime() && (
              <span className="font-mono text-sm font-bold text-white">
                Temps restant : {getRemainingTime()}
              </span>
            )}
          </div>
        </div>

        {/* Programme suivant */}
        {nextProgram && (
          <div 
            className="p-4 rounded-lg"
            style={{ backgroundColor: '#111827' }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-[#94A3B8]" />
              <span className="text-sm font-semibold text-[#F1F5F9]">⏭ À suivre : {nextProgram.title}</span>
            </div>
            <div className="font-mono text-sm font-bold text-white">
              {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileOnAirView
