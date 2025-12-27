/**
 * MobileOnAirCard - Carte ON AIR pour mobile
 * Toujours visible, prioritaire, design broadcast strict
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
        'text-white rounded-xl p-5 shadow-2xl border-4 border-white',
        className
      )}
      style={{
        backgroundColor: '#C1121F',
        boxShadow: '0 0 30px rgba(193, 18, 31, 0.6)',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Radio className="w-5 h-5" />
        <span className="font-bold text-sm uppercase tracking-wider">🔴 ON AIR</span>
      </div>
      
      <div className="font-mono text-lg font-bold mb-3">
        {startTime} – {endTime}
      </div>
      
      <h2 className="text-xl font-bold mb-4 leading-tight">{title}</h2>
      
      <div className="flex flex-wrap gap-2">
        {category && (
          <span className="bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">
            {category}
          </span>
        )}
        {type && (
          <span className="bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">
            {type}
          </span>
        )}
      </div>
    </div>
  )
}

export default MobileOnAirCard
