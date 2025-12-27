/**
 * MobileOnAirCard - Carte ON AIR pour mobile
 * Toujours visible, prioritaire, design broadcast
 */

import React from 'react'
import { Radio } from 'lucide-react'
import { cn } from '../../lib/utils'

interface MobileOnAirCardProps {
  title: string
  startTime: string
  endTime: string
  category?: string
  type?: string
  className?: string
}

const MobileOnAirCard: React.FC<MobileOnAirCardProps> = ({
  title,
  startTime,
  endTime,
  category,
  type,
  className,
}) => {
  return (
    <div
      className={cn(
        'bg-[#C1121F] text-white rounded-xl p-4 shadow-lg border-4 border-white',
        'animate-pulse',
        className
      )}
      style={{
        backgroundColor: '#C1121F',
        boxShadow: '0 0 20px rgba(193, 18, 31, 0.5)',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Radio className="w-5 h-5" />
        <span className="font-bold text-sm uppercase tracking-wider">🔴 ON AIR</span>
      </div>
      
      <div className="font-mono text-lg font-bold mb-2">
        {startTime} – {endTime}
      </div>
      
      <h2 className="text-xl font-bold mb-3 leading-tight">{title}</h2>
      
      <div className="flex flex-wrap gap-2">
        {category && (
          <span className="bg-white/20 text-white text-xs font-semibold px-2 py-1 rounded">
            {category}
          </span>
        )}
        {type && (
          <span className="bg-white/20 text-white text-xs font-semibold px-2 py-1 rounded">
            {type}
          </span>
        )}
      </div>
    </div>
  )
}

export default MobileOnAirCard

