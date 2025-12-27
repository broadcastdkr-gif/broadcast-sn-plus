/**
 * AlertListItem - Item d'alerte pour mobile
 * Design broadcast avec codes couleur stricts
 */

import React from 'react'
import { AlertTriangle, Radio, Clock, Bell } from 'lucide-react'
import { cn } from '../../lib/utils'

export type AlertType = 'preparation' | 'on-air' | 'anomaly' | 'warning'

interface AlertListItemProps {
  type: AlertType
  time: string
  title: string
  message?: string
  programTitle?: string
  onClick?: () => void
}

const AlertListItem: React.FC<AlertListItemProps> = ({
  type,
  time,
  title,
  message,
  programTitle,
  onClick,
}) => {
  const getAlertConfig = () => {
    switch (type) {
      case 'on-air':
        return {
          icon: <Radio className="w-5 h-5" />,
          color: '#C1121F', // Rouge ON AIR
          bgColor: 'rgba(193, 18, 31, 0.15)',
          borderColor: '#C1121F',
          textColor: 'text-[#C1121F]',
          label: '🔴 Critique',
        }
      case 'preparation':
        return {
          icon: <Clock className="w-5 h-5" />,
          color: '#F59E0B', // 🟠 Warning
          bgColor: 'rgba(245, 158, 11, 0.15)',
          borderColor: '#F59E0B',
          textColor: 'text-[#F59E0B]',
          label: '🟠 Warning',
        }
      case 'anomaly':
        return {
          icon: <AlertTriangle className="w-5 h-5" />,
          color: '#EF4444', // 🔴 Critical
          bgColor: 'rgba(239, 68, 68, 0.15)',
          borderColor: '#EF4444',
          textColor: 'text-[#EF4444]',
          label: '🔴 Critical',
        }
      case 'warning':
        return {
          icon: <Bell className="w-5 h-5" />,
          color: '#F59E0B', // 🟠 Warning
          bgColor: 'rgba(245, 158, 11, 0.15)',
          borderColor: '#F59E0B',
          textColor: 'text-[#F59E0B]',
          label: '🟠 Warning',
        }
      default:
        return {
          icon: <Bell className="w-5 h-5" />,
          color: '#94A3B8',
          bgColor: 'rgba(148, 163, 184, 0.1)',
          borderColor: '#94A3B8',
          textColor: 'text-[#94A3B8]',
          label: 'Info',
        }
    }
  }

  const config = getAlertConfig()

  return (
    <div
      className={cn(
        'flex items-start gap-4 p-4 rounded-lg border-l-4 cursor-pointer active:opacity-80 transition-opacity',
      )}
      style={{
        backgroundColor: config.bgColor,
        borderColor: config.borderColor,
      }}
      onClick={onClick}
    >
      <div className={cn('flex-shrink-0', config.textColor)}>
        {config.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <span className={cn('font-mono text-xs font-bold', config.textColor)}>
            {time}
          </span>
          <span className={cn('text-xs font-bold px-2 py-0.5 rounded', config.textColor)} style={{ backgroundColor: `${config.color}20` }}>
            {config.label}
          </span>
        </div>

        <h3 className={cn('font-bold text-base mb-1', config.textColor)}>
          {title}
        </h3>

        {programTitle && (
          <p className="text-sm text-[#F1F5F9] font-medium mb-1">
            📺 {programTitle}
          </p>
        )}

        {message && (
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}

export default AlertListItem
