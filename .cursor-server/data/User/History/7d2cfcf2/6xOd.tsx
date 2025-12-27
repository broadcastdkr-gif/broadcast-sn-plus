/**
 * RegieCurrentProgram - Programme en cours (zone centrale)
 * 
 * Affiche :
 * - Horaire : HH:mm → HH:mm
 * - TITRE PROGRAMME (TRÈS GRAND)
 * - Type de diffusion (Direct / PAD / Replay)
 * - Catégorie
 * - Barre de progression
 */

import React from 'react'
import RegieTimeline from './RegieTimeline'

interface Program {
  id: string
  title: string
  start: string // Format "HH:mm"
  end?: string // Format "HH:mm"
  typeDiffusion?: string
  category?: string
  type?: "LIVE" | "REPLAY" | "PAD" | "ADS" | "SPECIAL"
}

interface RegieCurrentProgramProps {
  program: Program | null
}

const RegieCurrentProgram: React.FC<RegieCurrentProgramProps> = ({ program }) => {
  if (!program) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px',
          backgroundColor: '#0F172A',
          borderRadius: '12px',
          border: '3px solid #3B82F6',
          padding: '3rem',
          boxShadow: '0 0 30px rgba(59, 130, 246, 0.3)'
        }}
      >
        <div
          style={{
            fontSize: '96px',
            marginBottom: '2rem',
            animation: 'regie-pulse 2s ease-in-out infinite'
          }}
        >
          🎵
        </div>
        <div
          style={{
            fontSize: '64px',
            color: '#3B82F6',
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: '1rem',
            letterSpacing: '2px',
            textShadow: '0 0 20px rgba(59, 130, 246, 0.5)'
          }}
        >
          PLAYLIST EN COURS
        </div>
        <div
          style={{
            fontSize: '32px',
            color: '#94A3B8',
            textAlign: 'center',
            fontStyle: 'italic'
          }}
        >
          Diffusion musicale automatique
        </div>
      </div>
    )
  }

  const typeDiffusion = program.typeDiffusion || program.type || 'PAD'
  const isDirect = typeDiffusion === 'Direct' || typeDiffusion === 'LIVE'
  const isPAD = typeDiffusion === 'PAD' || typeDiffusion === 'Autre'
  const isReplay = typeDiffusion === 'Replay' || typeDiffusion === 'REPLAY' || typeDiffusion === 'Rediffusion'

  // Couleurs selon le type
  const getBackgroundColor = () => {
    if (isDirect) return 'rgba(239, 68, 68, 0.1)' // red-500 avec opacité
    if (isPAD) return 'rgba(37, 99, 235, 0.1)' // blue-600 avec opacité
    if (isReplay) return 'rgba(107, 114, 128, 0.1)' // gray-500 avec opacité
    return 'rgba(30, 41, 59, 0.5)' // slate-800 par défaut
  }

  const getBorderColor = () => {
    if (isDirect) return '#EF4444' // red-500
    if (isPAD) return '#2563EB' // blue-600
    if (isReplay) return '#6B7280' // gray-500
    return '#1E293B' // slate-800 par défaut
  }

  const getTypeLabel = () => {
    if (isDirect) return 'DIRECT'
    if (isPAD) return 'PAD'
    if (isReplay) return 'REPLAY'
    return typeDiffusion.toUpperCase()
  }

  const endTime = program.end || (() => {
    // Calculer l'heure de fin basée sur la durée si end n'est pas fourni
    const [startHour, startMin] = program.start.split(':').map(Number)
    const duration = program.duration || 60 // Durée par défaut : 60 minutes
    const endDate = new Date()
    endDate.setHours(startHour, startMin + duration, 0, 0)
    return `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`
  })()

  return (
    <div
      style={{
        backgroundColor: getBackgroundColor(),
        border: `3px solid ${getBorderColor()}`,
        borderRadius: '16px',
        padding: '3rem',
        minHeight: '400px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        boxShadow: `0 0 30px ${getBorderColor()}40`
      }}
    >
      {/* Horaire */}
      <div
        style={{
          fontSize: '32px',
          fontWeight: 'bold',
          color: '#CBD5E1',
          marginBottom: '1rem',
          fontFamily: 'monospace'
        }}
      >
        {program.start} → {endTime}
      </div>

      {/* Titre (TRÈS GRAND) */}
      <div
        style={{
          fontSize: '72px',
          fontWeight: 'bold',
          color: '#FFFFFF',
          marginBottom: '2rem',
          lineHeight: '1.2',
          fontFamily: 'Helvetica, Arial, sans-serif',
          textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)'
        }}
      >
        {program.title}
      </div>

      {/* Type et Catégorie */}
      <div
        style={{
          display: 'flex',
          gap: '1.5rem',
          marginBottom: '2rem',
          flexWrap: 'wrap'
        }}
      >
        <div
          style={{
            backgroundColor: getBorderColor(),
            color: '#FFFFFF',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px',
            fontSize: '20px',
            fontWeight: 'bold',
            letterSpacing: '1px'
          }}
        >
          {getTypeLabel()}
        </div>
        {program.category && (
          <div
            style={{
              backgroundColor: '#1E293B',
              color: '#CBD5E1',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontSize: '20px',
              fontWeight: '500'
            }}
          >
            {program.category}
          </div>
        )}
      </div>

      {/* Barre de progression */}
      <RegieTimeline startTime={program.start} endTime={endTime} />
    </div>
  )
}

export default RegieCurrentProgram

