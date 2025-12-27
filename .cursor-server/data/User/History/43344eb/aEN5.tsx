/**
 * ProgramTimelineItem - Item de timeline verticale pour mobile
 * Heures à gauche, titres à droite
 */

import React from 'react'
import { cn } from '../../lib/utils'

interface ProgramTimelineItemProps {
  startTime: string
  endTime?: string
  title: string
  category?: string
  type?: string
  isOnAir?: boolean
  isNext?: boolean
  onClick?: () => void
}

const ProgramTimelineItem: React.FC<ProgramTimelineItemProps> = ({
  startTime,
  endTime,
  title,
  category,
  type,
  isOnAir = false,
  isNext = false,
  onClick,
}) => {
  return (
    <div
      className={cn(
        'flex items-start gap-4 py-3 px-4 rounded-lg transition-colors',
        'border-l-4',
        isOnAir
          ? 'bg-[#C1121F]/10 border-[#C1121F]'
          : isNext
          ? 'bg-amber-500/10 border-amber-500'
          : 'bg-[#111827] border-[#1F2A44]',
        onClick && 'cursor-pointer active:bg-[#111827]/50'
      )}
      onClick={onClick}
    >
      {/* Heure à gauche - Monospace */}
      <div className="flex-shrink-0 w-16">
        <div className="font-mono text-sm font-bold text-white">
          {startTime}
        </div>
        {endTime && (
          <div className="font-mono text-xs text-[#94A3B8] mt-0.5">
            {endTime}
          </div>
        )}
      </div>

      {/* Contenu à droite */}
      <div className="flex-1 min-w-0">
        <h3 className={cn(
          'font-semibold mb-1',
          isOnAir ? 'text-white text-base' : 'text-[#F1F5F9] text-sm'
        )}>
          {title}
        </h3>
        
        <div className="flex flex-wrap gap-2">
          {category && (
            <span className="text-xs px-2 py-0.5 rounded bg-[#1F2A44] text-[#94A3B8]">
              {category}
            </span>
          )}
          {type && (
            <span className="text-xs px-2 py-0.5 rounded bg-[#1F2A44] text-[#94A3B8]">
              {type}
            </span>
          )}
        </div>
      </div>

      {/* Badge ON AIR ou Next */}
      {isOnAir && (
        <div className="flex-shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#C1121F] text-white text-xs font-bold">
            🔴 ON
          </span>
        </div>
      )}
      {isNext && !isOnAir && (
        <div className="flex-shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500 text-white text-xs font-bold">
            ⏭
          </span>
        </div>
      )}
    </div>
  )
}

export default ProgramTimelineItem

