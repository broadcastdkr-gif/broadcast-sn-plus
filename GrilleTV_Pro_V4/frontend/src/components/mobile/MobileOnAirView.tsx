/**
 * MobileOnAirView - Vue dédiée ON AIR mobile (RÉGIE MOBILE)
 * Lisible à 1,5-2 mètres, aucun bouton dangereux, design broadcast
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
  const [elapsedTime, setElapsedTime] = useState('')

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

        // Charger programme suivant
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
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(loadBroadcastData, 30000)
    return () => clearInterval(interval)
  }, [])

  // Calculer la progression et le temps écoulé
  useEffect(() => {
    if (!onAirProgram) {
      setProgress(0)
      setElapsedTime('')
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

    // Calculer le temps écoulé
    if (elapsed >= 0) {
      const hours = Math.floor(elapsed / 60)
      const minutes = elapsed % 60
      if (hours > 0) {
        setElapsedTime(`${hours}h ${minutes}min`)
      } else {
        setElapsedTime(`${minutes}min`)
      }
    } else {
      setElapsedTime('')
    }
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

  // État vide : aucun programme ON AIR
  if (!onAirProgram) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-full pb-20 px-4"
        style={{ backgroundColor: '#0B1220' }}
      >
        <Radio className="w-20 h-20 text-[#94A3B8] mb-6" />
        <h2 className="text-2xl font-bold text-white text-center mb-3">Aucun programme ON AIR</h2>
        <p className="text-base text-[#94A3B8] text-center max-w-sm">
          Aucun programme n'est actuellement en diffusion
        </p>
        {nextProgram && (
          <div className="mt-8 p-4 rounded-lg max-w-sm" style={{ backgroundColor: '#111827' }}>
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-[#94A3B8]" />
              <span className="text-sm font-semibold text-[#F1F5F9]">⏭ Prochain : {nextProgram.title}</span>
            </div>
            <div className="font-mono text-sm font-bold text-white">
              {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header - EN DIRECT (fixe) */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-4 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm uppercase tracking-wider"
              style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}
            >
              <Radio className="w-5 h-5" />
              EN DIRECT
            </span>
          </div>
          <span className="font-mono text-lg font-bold text-white">
            {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
        <div className="font-mono text-base font-bold text-white">
          {formatTime(onAirProgram.start)} – {onAirProgram.end ? formatTime(onAirProgram.end) : '?'}
        </div>
      </div>

      {/* Contenu principal - Centré verticalement, lisible à 2m */}
      <div className="flex-1 flex flex-col justify-center px-6 py-8">
        {/* Programme ON AIR - Design critique, très gros */}
        <div 
          className="mb-8 p-8 rounded-2xl border-4 border-white shadow-2xl"
          style={{
            backgroundColor: '#C1121F',
            color: '#FFFFFF',
            boxShadow: '0 0 40px rgba(193, 18, 31, 0.7)',
          }}
        >
          <h1 className="text-4xl font-bold mb-6 leading-tight" style={{ fontSize: 'clamp(24px, 6vw, 36px)' }}>
            {onAirProgram.title}
          </h1>
          
          {onAirProgram.category && (
            <div className="mb-4">
              <span className="inline-block px-4 py-2 rounded-lg text-base font-semibold" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
                {onAirProgram.category}
              </span>
            </div>
          )}
          
          <div className="text-xl font-semibold">
            {getTypeLabel(onAirProgram.typeDiffusion || onAirProgram.type)}
          </div>
        </div>

        {/* Barre de progression temps réel */}
        <div className="mb-8">
          <div 
            className="h-6 rounded-full overflow-hidden mb-3"
            style={{ backgroundColor: '#1F2A44' }}
          >
            <div
              className="h-full transition-all duration-1000"
              style={{ 
                width: `${progress}%`,
                backgroundColor: '#C1121F',
                boxShadow: '0 0 15px rgba(193, 18, 31, 0.6)',
              }}
            />
          </div>
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <span className="font-mono text-lg font-bold text-white">
                {Math.round(progress)}%
              </span>
              {elapsedTime && (
                <span className="font-mono text-sm text-[#94A3B8]">
                  Écoulé : {elapsedTime}
                </span>
              )}
            </div>
            {getRemainingTime() && (
              <div className="flex flex-col items-end">
                <span className="font-mono text-lg font-bold text-white">
                  Restant : {getRemainingTime()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Programme suivant */}
        {nextProgram && (
          <div 
            className="p-6 rounded-xl"
            style={{ backgroundColor: '#111827' }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-5 h-5 text-[#94A3B8]" />
              <span className="text-base font-semibold text-[#F1F5F9]">⏭ À suivre</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{nextProgram.title}</h3>
            <div className="font-mono text-base font-bold text-white">
              {formatTime(nextProgram.start)} – {nextProgram.end ? formatTime(nextProgram.end) : '?'}
            </div>
            {nextProgram.category && (
              <div className="mt-2">
                <span className="text-sm px-3 py-1 rounded" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                  {nextProgram.category}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileOnAirView
