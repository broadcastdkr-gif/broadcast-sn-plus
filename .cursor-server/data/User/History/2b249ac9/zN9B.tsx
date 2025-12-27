/**
 * MobileBottomNav - Navigation bottom bar pour mobile
 * Accessible au pouce, toujours visible
 */

import React from 'react'
import { Calendar, CalendarDays, Radio, Bell, Menu } from 'lucide-react'
import { cn } from '../../lib/utils'

export type MobileView = 'today' | 'onair' | 'week' | 'alerts' | 'menu'

interface MobileBottomNavProps {
  currentView: MobileView
  onViewChange: (view: MobileView) => void
  onAirBadge?: number // Nombre d'alertes ON AIR
  alertsBadge?: number // Nombre d'alertes
}

const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onViewChange,
  onAirBadge,
  alertsBadge,
}) => {
  const navItems: Array<{
    id: MobileView
    label: string
    icon: React.ReactNode
    badge?: number
  }> = [
    {
      id: 'today',
      label: 'Aujourd\'hui',
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: 'onair',
      label: 'ON AIR',
      icon: <Radio className="w-5 h-5" />,
      badge: onAirBadge,
    },
    {
      id: 'week',
      label: 'Semaine',
      icon: <CalendarDays className="w-5 h-5" />,
    },
    {
      id: 'alerts',
      label: 'Alertes',
      icon: <Bell className="w-5 h-5" />,
      badge: alertsBadge,
    },
    {
      id: 'menu',
      label: 'Menu',
      icon: <Menu className="w-5 h-5" />,
    },
  ]

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 z-50 border-t safe-area-bottom"
      style={{
        backgroundColor: '#0B1220',
        borderColor: '#1F2A44',
      }}
    >
      <div className="flex items-center justify-around h-16 px-2" style={{ minHeight: '48px' }}>
        {navItems.map((item) => {
          const isActive = currentView === item.id
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 flex-1 h-full rounded-lg transition-colors',
                'active:opacity-70',
                isActive
                  ? 'text-[#C1121F]'
                  : 'text-[#94A3B8]'
              )}
              style={{
                minHeight: '48px',
                minWidth: '48px',
              }}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                {item.icon}
                {item.badge !== undefined && item.badge > 0 && (
                  <span 
                    className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white rounded-full"
                    style={{ backgroundColor: '#C1121F' }}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default MobileBottomNav

