import React from 'react'
import { Button, Badge } from './ui'
import { Moon, Sun, FileText, Cloud, LogOut, Plus, RefreshCw, Download, FileDown, Calendar, Upload, Menu, X, Settings, Save } from 'lucide-react'
import { cn } from '../lib/utils'
import CloudSyncIndicator from './CloudSyncIndicator'

interface HeaderProps {
  user: { email?: string; displayName?: string } | null
  theme: 'light' | 'dark'
  onThemeToggle: () => void
  onAddProgram: () => void
  onExportPDF: () => void
  onExportDayPDF?: () => void
  onExportCSV?: () => void
  onExportJSON?: () => void
  onImportJSON?: () => void
  onSaveCloud: () => void
  onSync: () => void
  onLogout: () => void
  programsCount?: number
  selectedDay?: string
  viewMode?: string
}

const Header: React.FC<HeaderProps> = ({
  user,
  theme,
  onThemeToggle,
  onAddProgram,
  onExportPDF,
  onExportDayPDF,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onSaveCloud,
  onSync,
  onLogout,
  programsCount = 0,
  selectedDay,
  viewMode,
}) => {
  const [showExportMenu, setShowExportMenu] = React.useState(false)
  const [showMobileMenu, setShowMobileMenu] = React.useState(false)
  const [showActionsMenu, setShowActionsMenu] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const actionsMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false)
      }
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false)
      }
    }
    if (showExportMenu || showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showExportMenu, showActionsMenu])
  return (
    <header 
      className="sticky top-0 z-50 w-full border-b-2 backdrop-blur-xl shadow-md"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--card-bg-solid)',
        opacity: 0.95,
      }}
    >
      <div className="container mx-auto px-4 sm:px-6">
        <div className="flex h-18 sm:h-20 items-center justify-between gap-4 sm:gap-6" style={{ minHeight: '4.5rem' }}>
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="relative">
              <img
                src={`${import.meta.env.BASE_URL || '/'}logo.png`}
                alt="Logo Broadcast SN"
                className="w-10 h-10 rounded-xl border-2 border-amber-500/30 shadow-lg shadow-amber-500/20"
              />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[var(--text-primary)] to-[var(--text-secondary)] bg-clip-text text-transparent">
                Broadcast SN
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                {user?.email || 'Non connecté'}
              </p>
            </div>
          </div>

          {/* Stats & Cloud Sync */}
          <div className="hidden md:flex items-center gap-2">
            <CloudSyncIndicator />
            <Badge variant="info" size="sm">
              {programsCount} programme{programsCount > 1 ? 's' : ''}
            </Badge>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <Button
              variant="primary"
              size="md"
              onClick={onAddProgram}
              leftIcon={<Plus className="w-4 h-4 sm:w-5 sm:h-5" />}
              className="hidden sm:inline-flex font-semibold text-sm sm:text-base px-4 py-2"
            >
              Ajouter
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={onAddProgram}
              leftIcon={<Plus className="w-5 h-5" />}
              className="sm:hidden px-3 py-2"
            />

            <div className="relative" ref={menuRef}>
              <Button
                variant="accent"
                size="sm"
                onClick={() => setShowExportMenu(!showExportMenu)}
                leftIcon={<Download className="w-4 h-4" />}
                className="hidden md:inline-flex"
              >
                Exporter
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => setShowExportMenu(!showExportMenu)}
                leftIcon={<Download className="w-4 h-4" />}
                className="md:hidden"
              />
              {showExportMenu && (
                <div 
                  className="absolute right-0 mt-2 w-56 rounded-xl shadow-lg border py-2 z-50 animate-fade-in"
                  style={{
                    backgroundColor: 'var(--card-bg-solid)',
                    borderColor: 'var(--card-border)',
                  }}
                >
                  <button
                    onClick={() => {
                      onExportPDF()
                      setShowExportMenu(false)
                    }}
                    className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-surface-hover transition-colors"
                    style={{ color: 'var(--card-text)' }}
                  >
                    <FileText className="w-4 h-4" />
                    Export PDF Hebdomadaire
                  </button>
                  {onExportDayPDF && (viewMode === "day" || viewMode === "week") && (
                    <button
                      onClick={() => {
                        onExportDayPDF()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 border-t mt-1 pt-2 hover:bg-surface-hover transition-colors"
                      style={{ 
                        color: 'var(--card-text)',
                        borderColor: 'var(--card-border)',
                      }}
                    >
                      <Calendar className="w-4 h-4" />
                      Export PDF {selectedDay || "Journalier"}
                    </button>
                  )}
                  {onExportCSV && (
                    <button
                      onClick={() => {
                        onExportCSV()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-surface-hover transition-colors"
                      style={{ color: 'var(--card-text)' }}
                    >
                      <FileDown className="w-4 h-4" />
                      Export CSV
                    </button>
                  )}
                  {onExportJSON && (
                    <button
                      onClick={() => {
                        onExportJSON()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 hover:bg-surface-hover transition-colors"
                      style={{ color: 'var(--card-text)' }}
                    >
                      <FileDown className="w-4 h-4" />
                      Export JSON
                    </button>
                  )}
                  {onImportJSON && (
                    <button
                      onClick={() => {
                        onImportJSON()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm flex items-center gap-2 border-t mt-1 pt-2 hover:bg-surface-hover transition-colors"
                      style={{ 
                        color: 'var(--card-text)',
                        borderColor: 'var(--card-border)',
                      }}
                    >
                      <Upload className="w-4 h-4" />
                      Importer JSON
                    </button>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={onSaveCloud}
              leftIcon={<Cloud className="w-4 h-4" />}
              className="hidden lg:inline-flex"
            >
              Sauvegarder
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onSaveCloud}
              leftIcon={<Cloud className="w-4 h-4" />}
              className="lg:hidden"
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={onSync}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              className="hidden xl:inline-flex"
            >
              Synchro
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSync}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              className="xl:hidden"
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={onThemeToggle}
              leftIcon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              className="hidden sm:inline-flex"
            >
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onThemeToggle}
              leftIcon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              className="sm:hidden"
            />

            <Button
              variant="danger"
              size="sm"
              onClick={onLogout}
              leftIcon={<LogOut className="w-4 h-4" />}
              className="hidden md:inline-flex"
            >
              Déconnexion
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={onLogout}
              leftIcon={<LogOut className="w-4 h-4" />}
              className="md:hidden"
            />
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header

