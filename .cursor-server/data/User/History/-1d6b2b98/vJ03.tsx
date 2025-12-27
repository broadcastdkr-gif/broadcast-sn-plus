/**
 * RegieTimeline - Barre de progression temps réel
 * 
 * Affiche la progression du programme en cours avec :
 * - Calcul basé sur start / end / heure serveur
 * - Couleurs : Vert (> 2 min) / Orange (< 2 min) / Rouge (dépassement)
 */

import React, { useEffect, useState } from 'react'

interface RegieTimelineProps {
  startTime: string // Format "HH:mm"
  endTime: string // Format "HH:mm"
  currentTime?: Date // Optionnel, utilise new Date() par défaut
}

const RegieTimeline: React.FC<RegieTimelineProps> = ({ 
  startTime, 
  endTime, 
  currentTime 
}) => {
  const [now, setNow] = useState(currentTime || new Date())
  const [progress, setProgress] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState<string>('')
  const [status, setStatus] = useState<'normal' | 'warning' | 'over'>('normal')

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const calculateProgress = () => {
      const [startHour, startMin] = startTime.split(':').map(Number)
      const [endHour, endMin] = endTime.split(':').map(Number)
      
      const startDate = new Date(now)
      startDate.setHours(startHour, startMin, 0, 0)
      
      const endDate = new Date(now)
      endDate.setHours(endHour, endMin, 0, 0)
      
      // Si l'heure de fin est avant l'heure de début, on suppose que c'est le lendemain
      if (endDate < startDate) {
        endDate.setDate(endDate.getDate() + 1)
      }

      const totalDuration = endDate.getTime() - startDate.getTime()
      const elapsed = now.getTime() - startDate.getTime()
      const remaining = endDate.getTime() - now.getTime()

      // Calcul du pourcentage de progression
      let progressPercent = (elapsed / totalDuration) * 100
      progressPercent = Math.max(0, Math.min(100, progressPercent))

      // Calcul du temps restant
      const remainingMinutes = Math.floor(remaining / 60000)
      const remainingSeconds = Math.floor((remaining % 60000) / 1000)

      let timeRemainingStr = ''
      if (remaining < 0) {
        // Programme terminé ou dépassé
        const overMinutes = Math.abs(remainingMinutes)
        timeRemainingStr = `+${overMinutes}min`
        setStatus('over')
      } else if (remainingMinutes < 2) {
        // Moins de 2 minutes restantes
        timeRemainingStr = `${remainingMinutes}min ${remainingSeconds}s`
        setStatus('warning')
      } else {
        // Plus de 2 minutes restantes
        timeRemainingStr = `${remainingMinutes}min`
        setStatus('normal')
      }

      setProgress(progressPercent)
      setTimeRemaining(timeRemainingStr)
    }

    calculateProgress()
  }, [startTime, endTime, now])

  const getStatusColor = () => {
    switch (status) {
      case 'normal': return '#10B981' // green-500
      case 'warning': return '#F59E0B' // amber-500
      case 'over': return '#EF4444' // red-500
      default: return '#6B7280' // gray-500
    }
  }

  return (
    <div style={{ width: '100%', marginTop: '1rem' }}>
      {/* Barre de progression */}
      <div
        style={{
          width: '100%',
          height: '12px',
          backgroundColor: '#1E293B',
          borderRadius: '6px',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: getStatusColor(),
            transition: 'width 0.5s ease, background-color 0.5s ease',
            boxShadow: `0 0 10px ${getStatusColor()}`
          }}
        />
      </div>

      {/* Temps restant */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.5rem',
          fontSize: '18px',
          fontWeight: 'bold',
          color: getStatusColor()
        }}
      >
        <span>{startTime} → {endTime}</span>
        <span>{timeRemaining}</span>
      </div>
    </div>
  )
}

export default RegieTimeline

