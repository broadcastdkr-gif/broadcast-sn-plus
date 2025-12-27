/**
 * MobileAlertsView - Vue alertes simplifiée mobile
 * Lecture rapide, historique clair
 */

import React from 'react'
import { AlertCircle, Clock, Radio, Bell } from 'lucide-react'
import { cn } from '../../lib/utils'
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
  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'on-air':
        return <Radio className="w-4 h-4" />
      case 'preparation':
        return <Clock className="w-4 h-4" />
      case 'anomaly':
        return <AlertCircle className="w-4 h-4" />
      default:
        return <Bell className="w-4 h-4" />
    }
  }

  const getAlertColor = (type: Alert['type']) => {
    switch (type) {
      case 'on-air':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'preparation':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      case 'anomaly':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    }
  }

  // Trier par type et temps (plus récent en premier)
  const sortedAlerts = [...alerts].sort((a, b) => {
    const typeOrder = { 'on-air': 0, 'anomaly': 1, 'preparation': 2, 'warning': 3 }
    const typeDiff = (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99)
    if (typeDiff !== 0) return typeDiff
    return b.time.localeCompare(a.time)
  })

  return (
    <div className="flex flex-col h-full pb-20 safe-area-bottom">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-slate-900 dark:bg-slate-950 border-b border-slate-800 px-4 py-3 safe-area-top">
        <h1 className="mobile-title">🔔 Alertes</h1>
        <p className="mobile-small text-slate-400 mt-1">
          {alerts.length} alerte{alerts.length > 1 ? 's' : ''}
        </p>
      </div>

      {/* Liste des alertes */}
      <div className="flex-1 overflow-y-auto mobile-scroll px-4 py-4">
        {sortedAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Bell className="w-12 h-12 text-slate-500 mb-4" />
            <p className="mobile-body text-slate-400 text-center">
              Aucune alerte pour le moment
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedAlerts.map((alert) => (
              <div
                key={alert.id}
                className={cn(
                  'mobile-program-card border-l-4',
                  getAlertColor(alert.type)
                )}
                onClick={() => onAlertTap?.(alert)}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    'flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0',
                    getAlertColor(alert.type)
                  )}>
                    {getAlertIcon(alert.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="mobile-time text-xs">
                        {alert.time}
                      </span>
                      <span className="mobile-badge text-xs">
                        {alert.type === 'on-air' ? 'ON AIR' : 
                         alert.type === 'preparation' ? 'Préparation' :
                         alert.type === 'anomaly' ? 'Anomalie' : 'Alerte'}
                      </span>
                    </div>
                    <h3 className="mobile-body font-semibold mb-1">{alert.title}</h3>
                    {alert.programTitle && (
                      <p className="mobile-small text-slate-300 mb-1">
                        {alert.programTitle}
                      </p>
                    )}
                    {alert.message && (
                      <p className="mobile-small text-slate-400">
                        {alert.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default MobileAlertsView

