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
  categories,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([])
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [searchHistory, setSearchHistory] = useState<string[]>([])

  // Charger l'historique de recherche depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem('grille-search-history')
    if (saved) {
      try {
        setSearchHistory(JSON.parse(saved).slice(0, 5))
      } catch {
        // Ignorer les erreurs de parsing
      }
    }
  }, [])

  // Sauvegarder l'historique
  const saveToHistory = (term: string) => {
    if (!term.trim()) return
    const updated = [term, ...searchHistory.filter(h => h !== term)].slice(0, 5)
    setSearchHistory(updated)
    localStorage.setItem('grille-search-history', JSON.stringify(updated))
  }

  // Suggestions basées sur les catégories et types
  useEffect(() => {
    if (filters.search.length > 0) {
      const term = filters.search.toLowerCase()
      const suggestions: string[] = []
      
      // Suggestions depuis les catégories
      categories?.forEach(cat => {
        if (cat.name.toLowerCase().includes(term) && !suggestions.includes(cat.name)) {
          suggestions.push(cat.name)
        }
      })
      
      // Suggestions depuis l'historique
      searchHistory.forEach(h => {
        if (h.toLowerCase().includes(term) && !suggestions.includes(h)) {
          suggestions.push(h)
        }
      })
      
      setSearchSuggestions(suggestions.slice(0, 5))
    } else {
      setSearchSuggestions([])
    }
  }, [filters.search, categories, searchHistory])

  const handleSearchChange = (value: string) => {
    onFiltersChange({ search: value })
  }

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (filters.search.trim()) {
      saveToHistory(filters.search.trim())
      setSearchSuggestions([])
      searchInputRef.current?.blur()
    }
  }

  const clearSearch = () => {
    onFiltersChange({ search: '' })
    searchInputRef.current?.focus()
  }

  const applySuggestion = (suggestion: string) => {
    onFiltersChange({ search: suggestion })
    saveToHistory(suggestion)
    setSearchSuggestions([])
  }

  const hasActiveFilters = filters.search || filters.type !== 'ALL' || filters.category !== 'ALL'

  return (
    <div 
      className="sticky top-[4.5rem] sm:top-20 z-40 border-b-2 shadow-sm"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--card-bg-solid)',
      }}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            {/* Recherche améliorée */}
            <div className="flex-1 min-w-[200px] sm:min-w-[300px] max-w-2xl relative">
              <div className="relative">
                <Input
                  ref={searchInputRef}
                  placeholder="Rechercher par titre, catégorie, description, horaire..."
                  value={filters.search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearchSubmit(e)
                    } else if (e.key === 'Escape') {
                      clearSearch()
                    }
                  }}
                  leftIcon={<Search className="w-4 h-4 sm:w-5 sm:h-5" />}
                  rightIcon={filters.search ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                      title="Effacer la recherche"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : undefined}
                  className="w-full text-sm sm:text-base py-2.5 sm:py-3 pr-10"
                />
                
                {/* Suggestions */}
                {searchSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {searchSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applySuggestion(suggestion)}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
                      >
                        <Search className="w-4 h-4 text-gray-400" />
                        <span>{suggestion}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Indicateurs de recherche active */}
              {filters.search && (
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-gray-500">
                    Recherche: "{filters.search}"
                  </span>
                  {searchHistory.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs text-gray-400">Historique:</span>
                      {searchHistory.slice(0, 3).map((term, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => applySuggestion(term)}
                          className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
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

