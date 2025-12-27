/**
 * MobileAppWrapper - Wrapper pour l'application mobile/tablette
 * Gère le routing conditionnel selon le device
 */

import React, { useState, useMemo } from 'react'
import { useDeviceDetection } from '../../hooks/useDeviceDetection'
import MobileBottomNav, { MobileView } from './MobileBottomNav'
import MobileTodayView from './MobileTodayView'
import MobileOnAirView from './MobileOnAirView'
import MobileWeekView from './MobileWeekView'
import MobileAlertsView from './MobileAlertsView'
import TabletSplitView from '../tablet/TabletSplitView'
import TabletRegieView from '../tablet/TabletRegieView'

interface Program {
  id: string
  title: string
  start: string
  end?: string
  category?: string
  typeDiffusion?: string
  type?: "LIVE" | "REPLAY" | "PAD" | "ADS" | "SPECIAL"
  opStatus?: string
  days: string[]
  description?: string
}

interface MobileAppWrapperProps {
  programs: Program[]
  currentDay: string
  currentGridId?: string
  onProgramTap?: (program: Program) => void
  alerts?: Array<{
    id: string
    type: 'preparation' | 'on-air' | 'anomaly' | 'warning'
    title: string
    time: string
    message?: string
    programTitle?: string
  }>
}

const MobileAppWrapper: React.FC<MobileAppWrapperProps> = ({
  programs,
  currentDay,
  onProgramTap,
  alerts = [],
}) => {
  const device = useDeviceDetection()
  const [mobileView, setMobileView] = useState<MobileView>('today')

  // Compter les alertes
  const onAirCount = useMemo(() => {
    const onAirPrograms = programs.filter(p => p.opStatus === 'ON_AIR')
    return onAirPrograms.length
  }, [programs])

  const alertsCount = alerts.length

  // Tablette : Split view
  if (device.isTablet && device.orientation === 'landscape') {
    return (
      <div className="h-screen overflow-hidden bg-slate-900 dark:bg-slate-950">
        <TabletSplitView
          main={
            <div className="p-6">
              <h1 className="tablet-title mb-6">Grille du Jour</h1>
              <div className="space-y-3">
                {programs
                  .filter(p => {
                    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
                    const todayIndex = new Date().getDay()
                    const todayName = days[todayIndex]
                    return p.days?.includes?.(todayName) || p.days?.includes?.(currentDay)
                  })
                  .sort((a, b) => {
                    const [aH, aM] = a.start.split(':').map(Number)
                    const [bH, bM] = b.start.split(':').map(Number)
                    return (aH * 60 + aM) - (bH * 60 + bM)
                  })
                  .map((program) => (
                    <div
                      key={program.id}
                      className={`mobile-program-card ${program.opStatus === 'ON_AIR' ? 'on-air' : ''}`}
                      onClick={() => onProgramTap?.(program)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="tablet-time mb-1">{program.start}</div>
                          <h3 className="tablet-body font-medium">{program.title}</h3>
                        </div>
                        {program.category && (
                          <span className="mobile-badge">{program.category}</span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          }
          sidebar={
            <TabletRegieView programs={programs} currentDay={currentDay} />
          }
        />
      </div>
    )
  }

  // Mobile : Navigation bottom bar
  return (
    <div className="h-screen overflow-hidden bg-slate-900 dark:bg-slate-950">
      {/* Vue actuelle */}
      <div className="h-full pb-16">
        {mobileView === 'today' && (
          <MobileTodayView
            programs={programs}
            currentDay={currentDay}
            onProgramTap={onProgramTap}
          />
        )}
        {mobileView === 'onair' && (
          <MobileOnAirView
            programs={programs}
            currentDay={currentDay}
          />
        )}
        {mobileView === 'week' && (
          <MobileWeekView
            programs={programs}
            onProgramTap={onProgramTap}
          />
        )}
        {mobileView === 'alerts' && (
          <MobileAlertsView
            alerts={alerts}
            onAlertTap={(alert) => {
              // Trouver le programme associé si possible
              const program = programs.find(p => p.title === alert.programTitle)
              if (program) onProgramTap?.(program)
            }}
          />
        )}
        {mobileView === 'menu' && (
          <div className="flex flex-col items-center justify-center h-full px-4">
            <p className="mobile-body text-slate-400 text-center">
              Menu - Fonctionnalités à venir
            </p>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <MobileBottomNav
        currentView={mobileView}
        onViewChange={setMobileView}
        onAirBadge={onAirCount}
        alertsBadge={alertsCount}
      />
    </div>
  )
}

export default MobileAppWrapper

