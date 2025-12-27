/**
 * AlertListItem - Item d'alerte pour mobile
 * Design broadcast avec codes couleur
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
          color: '#C1121F',
          bgColor: 'bg-[#C1121F]/10',
          borderColor: 'border-[#C1121F]',
          textColor: 'text-[#C1121F]',
        }
      case 'preparation':
        return {
          icon: <Clock className="w-5 h-5" />,
          color: '#FF9F1C',
          bgColor: 'bg-[#FF9F1C]/10',
          borderColor: 'border-[#FF9F1C]',
          textColor: 'text-[#FF9F1C]',
        }
      case 'anomaly':
        return {
          icon: <AlertTriangle className="w-5 h-5" />,
          color: '#EF4444',
          bgColor: 'bg-[#EF4444]/10',
          borderColor: 'border-[#EF4444]',
          textColor: 'text-[#EF4444]',
        }
      case 'warning':
        return {
          icon: <Bell className="w-5 h-5" />,
          color: '#F59E0B',
          bgColor: 'bg-[#F59E0B]/10',
          borderColor: 'border-[#F59E0B]',
          textColor: 'text-[#F59E0B]',
        }
      default:
        return {
          icon: <Bell className="w-5 h-5" />,
          color: '#94A3B8',
          bgColor: 'bg-[#94A3B8]/10',
          borderColor: 'border-[#94A3B8]',
          textColor: 'text-[#94A3B8]',
        }
    }
  }

  const config = getAlertConfig()

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-4 rounded-lg border-l-4',
        config.bgColor,
        config.borderColor,
        onClick && 'cursor-pointer active:opacity-80'
      )}
      onClick={onClick}
    >
      <div className={cn('flex-shrink-0', config.textColor)}>
        {config.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={cn('font-mono text-xs font-bold', config.textColor)}>
            {time}
          </span>
          <h3 className={cn('font-bold text-sm', config.textColor)}>
            {title}
          </h3>
        </div>

        {programTitle && (
          <p className="text-sm text-[#F1F5F9] font-medium mb-1">
            {programTitle}
          </p>
        )}

        {message && (
          <p className="text-xs text-[#94A3B8]">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}

function getAlertConfig() {
  // Cette fonction sera remplacée par la logique dans le composant
  return {}
}

export default AlertListItem

