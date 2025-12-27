/**
 * RegieOnAirView - Vue principale du mode Régie ON AIR
 * 
 * Mode lecture seule, optimisé pour lisibilité à distance (3-5 mètres)
 * Aucune écriture en base, aucune modification de données
 */

import React, { useEffect, useState, useMemo } from 'react'
import RegieHeader from './RegieHeader'
import RegieCurrentProgram from './RegieCurrentProgram'
import RegieNextProgram from './RegieNextProgram'
import { Modal } from '../ui'
import { AlertCircle, X } from 'lucide-react'

interface Program {
  id: string
  title: string
  start: string // Format "HH:mm"
  end?: string // Format "HH:mm"
  duration?: number
  typeDiffusion?: string
  category?: string
  type?: "LIVE" | "REPLAY" | "PAD" | "ADS" | "SPECIAL"
  days: string[]
}

interface RegieOnAirViewProps {
  programs: Program[]
  currentDay?: string
}

const RegieOnAirView: React.FC<RegieOnAirViewProps> = ({ programs, currentDay }) => {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [alert, setAlert] = useState<{
    type: 'no_program' | 'overlap' | 'missing_next'
    message: string
  } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Mise à jour de l'heure chaque seconde
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Détection du jour actuel
  const today = useMemo(() => {
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
    return currentDay || days[new Date().getDay()]
  }, [currentDay])

  // Filtrer les programmes du jour actuel
  const todayPrograms = useMemo(() => {
    return programs.filter(p => p.days.includes(today))
  }, [programs, today])

  // Trouver le programme en cours et le suivant
  const { currentProgram, nextProgram } = useMemo(() => {
    const now = currentTime
    const currentHour = now.getHours()
    const currentMin = now.getMinutes()
    const currentTimeMinutes = currentHour * 60 + currentMin

    let current: Program | null = null
    let next: Program | null = null

    // Trier les programmes par heure de début
    const sortedPrograms = [...todayPrograms].sort((a, b) => {
      const [aHour, aMin] = a.start.split(':').map(Number)
      const [bHour, bMin] = b.start.split(':').map(Number)
      return (aHour * 60 + aMin) - (bHour * 60 + bMin)
    })

    for (let i = 0; i < sortedPrograms.length; i++) {
      const program = sortedPrograms[i]
      const [startHour, startMin] = program.start.split(':').map(Number)
      const startTimeMinutes = startHour * 60 + startMin

      // Calculer l'heure de fin
      const endTime = program.end || (() => {
        const duration = program.duration || 60
        const endDate = new Date()
        endDate.setHours(startHour, startMin + duration, 0, 0)
        return `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`
      })()
      const [endHour, endMin] = endTime.split(':').map(Number)
      const endTimeMinutes = endHour * 60 + endMin

      // Vérifier si le programme est en cours
      if (currentTimeMinutes >= startTimeMinutes && currentTimeMinutes < endTimeMinutes) {
        current = program
        // Le suivant est le prochain programme après celui-ci
        if (i + 1 < sortedPrograms.length) {
          next = sortedPrograms[i + 1]
        }
        break
      }

      // Si on n'a pas encore trouvé de programme en cours, le prochain est le premier à venir
      if (!current && currentTimeMinutes < startTimeMinutes) {
        next = program
        break
      }
    }

    return { currentProgram: current, nextProgram: next }
  }, [todayPrograms, currentTime])

  // Détection des alertes
  useEffect(() => {
    if (!currentProgram) {
      setAlert({
        type: 'no_program',
        message: 'Aucun programme en cours de diffusion'
      })
    } else if (!nextProgram) {
      setAlert({
        type: 'missing_next',
        message: 'Aucun programme suivant prévu'
      })
    } else {
      setAlert(null)
    }
  }, [currentProgram, nextProgram])

  // Gestion du plein écran
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  return (
    <div
      className="regie-onair-view"
      style={{
        minHeight: '100vh',
        backgroundColor: '#020617', // slate-950
        color: '#FFFFFF',
        paddingTop: '80px', // Hauteur du header fixe
        padding: '80px 2rem 2rem 2rem'
      }}
    >
      <RegieHeader />

      {/* Contenu principal */}
      <div
        style={{
          maxWidth: '1400px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '2rem'
        }}
      >
        {/* Programme en cours */}
        <RegieCurrentProgram program={currentProgram} />

        {/* Programme suivant */}
        <div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#F59E0B',
              marginBottom: '1rem',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}
          >
            Programme suivant
          </div>
          <RegieNextProgram program={nextProgram} />
        </div>
      </div>

      {/* Overlay d'alerte */}
      {alert && (
        <Modal
          isOpen={true}
          onClose={() => setAlert(null)}
          title=""
          size="large"
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '3rem',
              gap: '2rem',
              minHeight: '400px'
            }}
          >
            <AlertCircle size={80} color="#EF4444" />
            <div
              style={{
                fontSize: '48px',
                fontWeight: 'bold',
                color: '#FFFFFF',
                textAlign: 'center'
              }}
            >
              {alert.message}
            </div>
            <div
              style={{
                display: 'flex',
                gap: '1.5rem',
                marginTop: '2rem'
              }}
            >
              <button
                onClick={() => setAlert(null)}
                style={{
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  padding: '1.5rem 3rem',
                  fontSize: '24px',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                }}
              >
                CONFIRMER
              </button>
              <button
                onClick={() => setAlert(null)}
                style={{
                  backgroundColor: '#64748B',
                  color: '#FFFFFF',
                  padding: '1.5rem 3rem',
                  fontSize: '24px',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                }}
              >
                IGNORER
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default RegieOnAirView

