/**
 * MobileAlertsView - Vue alertes mobile
 * Supervision rapide, tous types d'alertes, badges couleurs broadcast
 */

import React, { useMemo } from 'react'
import { Bell, AlertTriangle, Radio, Clock } from 'lucide-react'
import AlertListItem, { type AlertType } from './AlertListItem'

interface Alert {
  id: string
  type: 'preparation' | 'on-air' | 'anomaly' | 'warning'
  title: string
  time: string
  message?: string
  programTitle?: string
}

interface MobileAlertsViewProps {
  alerts: Alert[]
  onAlertTap?: (alert: Alert) => void
}

const MobileAlertsView: React.FC<MobileAlertsViewProps> = ({ alerts, onAlertTap }) => {
  // Trier par priorité et temps (plus récent en premier)
  const sortedAlerts = useMemo(() => {
    return [...alerts].sort((a, b) => {
      // Priorité : on-air > anomaly > preparation > warning
      const typeOrder: Record<string, number> = { 
        'on-air': 0, 
        'anomaly': 1, 
        'preparation': 2, 
        'warning': 3 
      }
      const typeDiff = (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99)
      if (typeDiff !== 0) return typeDiff
      // Plus récent en premier
      return b.time.localeCompare(a.time)
    })
  }, [alerts])

  // Compter par type
  const counts = useMemo(() => {
    return {
      critical: sortedAlerts.filter(a => a.type === 'on-air' || a.type === 'anomaly').length,
      warning: sortedAlerts.filter(a => a.type === 'preparation' || a.type === 'warning').length,
      total: sortedAlerts.length,
    }
  }, [sortedAlerts])

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom overflow-hidden"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header fixe */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-4 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-white">🔔 Alertes</h1>
          <div className="flex items-center gap-3">
            {counts.critical > 0 && (
              <span className="text-xs font-bold px-2 py-1 rounded" style={{ backgroundColor: '#C1121F', color: '#FFFFFF' }}>
                🔴 {counts.critical}
              </span>
            )}
            {counts.warning > 0 && (
              <span className="text-xs font-bold px-2 py-1 rounded" style={{ backgroundColor: '#F59E0B', color: '#FFFFFF' }}>
                🟠 {counts.warning}
              </span>
            )}
          </div>
        </div>
        <p className="text-sm text-[#94A3B8]">
          {counts.total} alerte{counts.total > 1 ? 's' : ''} au total
        </p>
      </div>

      {/* Liste des alertes - Scroll vertical */}
      <div className="flex-1 overflow-y-auto px-4 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
        {sortedAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Bell className="w-16 h-16 text-[#94A3B8] mb-4" />
            <p className="text-base text-[#94A3B8] text-center">
              Aucune alerte pour le moment
            </p>
            <p className="text-sm text-[#64748B] text-center mt-2">
              Toutes les alertes seront affichées ici
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedAlerts.map((alert) => (
              <AlertListItem
                key={alert.id}
                type={alert.type as AlertType}
                time={alert.time}
                title={alert.title}
                message={alert.message}
                programTitle={alert.programTitle}
                onClick={() => onAlertTap?.(alert)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileAlertsView
