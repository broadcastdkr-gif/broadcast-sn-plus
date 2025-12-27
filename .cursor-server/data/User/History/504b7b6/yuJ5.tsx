/**
 * Sélecteur de mode UI pour GrilleTV Pro V4
 * Permet de basculer entre STANDARD, REGIE et DIRECTION
 */

import React from 'react'
import { useUIModeStore, type UIMode } from '../lib/uiModeStore'
import { Button } from './ui'
import { Monitor, Radio, BarChart3 } from 'lucide-react'
import { cn } from '../lib/utils'

const UIModeSelector: React.FC = () => {
  const { mode, setMode } = useUIModeStore()

  const modes: Array<{ value: UIMode; label: string; icon: React.ComponentType<{ className?: string }>; description: string }> = [
    {
      value: 'STANDARD',
      label: 'Standard',
      icon: Monitor,
      description: 'Interface standard pour production/coordination',
    },
    {
      value: 'REGIE',
      label: 'Régie ON AIR',
      icon: Radio,
      description: 'Mode optimisé pour régie live (lisibilité maximale)',
    },
    {
      value: 'DIRECTION',
      label: 'Direction',
      icon: BarChart3,
      description: 'Vue globale avec statistiques pour direction des programmes',
    },
  ]

  return (
    <div className="flex items-center gap-0.5 border-l pl-1.5 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
      {modes.map((m) => {
        const Icon = m.icon
        const isActive = mode === m.value
        return (
          <Button
            key={m.value}
            variant={isActive ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setMode(m.value)}
            leftIcon={<Icon className="w-3.5 h-3.5" />}
            className={cn(
              'font-medium text-xs px-2 py-1.5 transition-all whitespace-nowrap',
              isActive && 'shadow-md'
            )}
            title={m.description}
          >
            <span className="hidden xl:inline">{m.label}</span>
            <span className="xl:hidden">{m.label.split(' ')[0]}</span>
          </Button>
        )
      })}
    </div>
  )
}

export default UIModeSelector

