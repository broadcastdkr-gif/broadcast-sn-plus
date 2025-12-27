import React, { useState, useRef, useEffect } from 'react'
import { Input, Button } from './ui'
import { Search, X, Filter, Clock, Tag, Calendar } from 'lucide-react'
import { cn } from '../lib/utils'

export interface LegendCategory {
  id: string
  name: string
  color?: string
}

export interface LegendBarProps {
  categories?: LegendCategory[]
  selectedDay?: string
  onSelectDay?: (day: string) => void
  viewMode: 'day' | 'week' | 'dashboard'
  onViewModeChange: (view: 'day' | 'week' | 'dashboard') => void
  filters: {
    search: string
    type: string
    category: string
  }
  onFiltersChange: (patch: Partial<{
    search: string
    type: string
    category: string
  }>) => void
}

const LegendBar: React.FC<LegendBarProps> = ({
  filters,
  onFiltersChange,
}) => {

  return (
    <div 
      className="sticky top-[4.5rem] sm:top-20 z-40 border-b-2 shadow-sm"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--card-bg-solid)',
      }}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          {/* Recherche */}
          <div className="flex-1 min-w-[200px] sm:min-w-[250px] max-w-md">
            <Input
              placeholder="Rechercher un programme..."
              value={filters.search}
              onChange={(e) => onFiltersChange({ search: e.target.value })}
              leftIcon={<Search className="w-4 h-4 sm:w-5 sm:h-5" />}
              className="w-full text-sm sm:text-base py-2.5 sm:py-3"
            />
          </div>

          {/* Filtre type */}
          <select
            value={filters.type}
            onChange={(e) => onFiltersChange({ type: e.target.value })}
            className="px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl border-2 text-sm sm:text-base font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
            style={{
              backgroundColor: 'var(--card-bg-solid)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="ALL">Tous types</option>
            <option value="Direct">Direct</option>
            <option value="PAD">PAD</option>
            <option value="Rediffusion">Rediffusion</option>
            <option value="Replay">Replay</option>
            <option value="Spécial">Spécial</option>
          </select>
        </div>
      </div>
    </div>
  )
}

export default LegendBar

