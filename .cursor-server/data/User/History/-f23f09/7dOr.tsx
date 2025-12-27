/**
 * MobileAppWrapper - Wrapper pour l'application mobile/tablette
 * Gère le routing conditionnel selon le device
 * Architecture mobile claire avec bottom navigation fixe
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
import type { Program } from '../AppModernV3'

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

  // Compter les programmes ON AIR
  const onAirCount = useMemo(() => {
    return programs.filter(p => p.opStatus === 'ON_AIR' || p.opStatus === 'AIRED').length
  }, [programs])

  const alertsCount = alerts.length

  // Tablette Landscape : Split view 70/30
  if (device.isTablet && device.orientation === 'landscape') {
    return (
      <div className="h-screen overflow-hidden" style={{ backgroundColor: '#0B1220' }}>
        <TabletSplitView
          main={
            <div className="p-6">
              <h1 className="text-2xl font-bold text-white mb-6">Grille du Jour</h1>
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
                  .map((program) => {
                    const isOnAir = program.opStatus === 'ON_AIR' || program.opStatus === 'AIRED'
                    return (
                      <div
                        key={program.id}
                        className={`p-4 rounded-lg cursor-pointer active:opacity-80 transition-opacity border-l-4 ${
                          isOnAir ? 'bg-[#C1121F]/15 border-[#C1121F]' : 'bg-[#111827] border-[#1F2A44]'
                        }`}
                        onClick={() => onProgramTap?.(program)}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="font-mono text-base font-bold text-white mb-1">
                              {program.start}
                            </div>
                            <h3 className="text-lg font-semibold text-white">{program.title}</h3>
                            {program.category && (
                              <span className="text-xs px-2 py-1 rounded mt-2 inline-block" style={{ backgroundColor: '#1F2A44', color: '#94A3B8' }}>
                                {program.category}
                              </span>
                            )}
                          </div>
                          {isOnAir && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold" style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}>
                              🔴 ON
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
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

  // Mobile : Navigation bottom bar fixe
  return (
    <div className="h-screen overflow-hidden" style={{ backgroundColor: '#0B1220' }}>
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
          <div className="flex flex-col h-full px-4 py-6" style={{ backgroundColor: '#0B1220' }}>
            <h1 className="text-xl font-bold text-white mb-6">Menu</h1>
            <div className="space-y-4">
              <div className="p-4 rounded-lg" style={{ backgroundColor: '#111827' }}>
                <h3 className="text-base font-semibold text-white mb-2">📊 Statistiques</h3>
                <p className="text-sm text-[#94A3B8]">
                  {programs.length} programme{programs.length > 1 ? 's' : ''} au total
                </p>
                <p className="text-sm text-[#94A3B8] mt-1">
                  {onAirCount} programme{onAirCount > 1 ? 's' : ''} ON AIR
                </p>
              </div>
              <div className="p-4 rounded-lg" style={{ backgroundColor: '#111827' }}>
                <h3 className="text-base font-semibold text-white mb-2">🔔 Alertes</h3>
                <p className="text-sm text-[#94A3B8]">
                  {alertsCount} alerte{alertsCount > 1 ? 's' : ''} active{alertsCount > 1 ? 's' : ''}
                </p>
              </div>
              <div className="p-4 rounded-lg" style={{ backgroundColor: '#111827' }}>
                <h3 className="text-base font-semibold text-white mb-2">ℹ️ À propos</h3>
                <p className="text-sm text-[#94A3B8]">
                  GrilleTV Pro v4.4
                </p>
                <p className="text-sm text-[#94A3B8] mt-1">
                  Broadcast SN+
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation - Toujours visible */}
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
