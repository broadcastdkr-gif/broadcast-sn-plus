/**
 * MobileAlertsView - Vue alertes simplifiée mobile
 * Lecture rapide, historique clair, design broadcast
 */

import React from 'react'
import { Bell } from 'lucide-react'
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
  // Trier par type et temps (plus récent en premier)
  const sortedAlerts = [...alerts].sort((a, b) => {
    const typeOrder: Record<string, number> = { 'on-air': 0, 'anomaly': 1, 'preparation': 2, 'warning': 3 }
    const typeDiff = (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99)
    if (typeDiff !== 0) return typeDiff
    return b.time.localeCompare(a.time)
  })

  return (
    <div 
      className="flex flex-col h-full pb-20 safe-area-bottom"
      style={{ backgroundColor: '#0B1220' }}
    >
      {/* Header */}
      <div 
        className="sticky top-0 z-10 border-b px-4 py-3 safe-area-top"
        style={{ 
          backgroundColor: '#0B1220',
          borderColor: '#1F2A44',
        }}
      >
        <h1 className="text-lg font-bold text-white mb-1">🔔 Alertes</h1>
        <p className="text-sm text-[#94A3B8]">
          {alerts.length} alerte{alerts.length > 1 ? 's' : ''}
        </p>
      </div>

      {/* Liste des alertes */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {sortedAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Bell className="w-12 h-12 text-[#94A3B8] mb-4" />
            <p className="text-base text-[#94A3B8] text-center">
              Aucune alerte pour le moment
            </p>
          </div>
        ) : (
          <div className="space-y-2">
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
