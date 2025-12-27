import React from 'react'
import { Button, Badge } from './ui'
import { Moon, Sun, FileText, Cloud, LogOut, Plus, RefreshCw, Download, FileDown, Calendar, Upload, Menu, X, Settings, Save } from 'lucide-react'
import { cn } from '../lib/utils'
import CloudSyncIndicator from './CloudSyncIndicator'
import UIModeSelector from './UIModeSelector'

interface HeaderProps {
  user: { email?: string; displayName?: string } | null
  theme: 'light' | 'dark'
  onThemeToggle: () => void
  onAddProgram: () => void
  onExportPDF: () => void
  onExportDayPDF?: () => void
  onExportCSV?: () => void
  onExportJSON?: () => void
  onExportEPG?: () => void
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
  onExportEPG,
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
  const [currentTime, setCurrentTime] = React.useState(new Date())
  const menuRef = React.useRef<HTMLDivElement>(null)
  const actionsMenuRef = React.useRef<HTMLDivElement>(null)

  // Mise à jour de l'heure chaque seconde
  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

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
      <div className="container mx-auto px-2 sm:px-4">
        <div 
          className="flex h-16 sm:h-18 items-center justify-between gap-1 sm:gap-2" 
          style={{ 
            minHeight: '4rem', 
            flexWrap: 'nowrap', 
            overflowX: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          {/* Logo & Brand - Version compacte */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <img
                src={`${import.meta.env.BASE_URL || '/'}logo.png`}
                alt="Logo Broadcast SN"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg border-2 border-amber-500/30 shadow-lg shadow-amber-500/20"
              />
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 sm:w-3 sm:h-3 bg-emerald-500 rounded-full border border-white dark:border-slate-900 animate-pulse" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-[var(--text-primary)] to-[var(--text-secondary)] bg-clip-text text-transparent">
                Broadcast SN
              </h1>
              <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                {user?.email?.split('@')[0] || 'Non connecté'}
              </p>
            </div>
          </div>

          {/* Heure live & Statut LIVE - Version compacte */}
          <div className="hidden sm:flex items-center gap-2 border-l pl-2 flex-shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="broadcast-time text-sm sm:text-base font-bold">
              {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-[#E10600] rounded-full animate-pulse" style={{ boxShadow: '0 0 6px rgba(225, 6, 0, 0.6)' }} />
              <span className="broadcast-title text-xs font-bold uppercase">LIVE</span>
            </div>
          </div>

          {/* Stats & Cloud Sync - Version compacte */}
          <div className="hidden md:flex items-center gap-1.5 flex-shrink-0">
            <CloudSyncIndicator />
            <Badge variant="info" size="sm" className="text-xs px-1.5 py-0.5">
              {programsCount} prog{programsCount > 1 ? 's' : ''}
            </Badge>
          </div>

          {/* Actions principales - Desktop - Optimisé pour visibilité */}
          <div className="hidden md:flex items-center gap-1 flex-nowrap flex-shrink-0">
            {/* Bouton principal : Ajouter un programme */}
            <Button
              variant="primary"
              size="sm"
              onClick={onAddProgram}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="font-bold text-xs px-2 py-1.5 shadow-lg hover:shadow-xl hover:scale-105 transition-all whitespace-nowrap flex-shrink-0"
            >
              <span className="hidden lg:inline">Nouveau</span>
              <span className="lg:hidden">+</span>
            </Button>

            {/* Groupe : Export/Import */}
            <div className="relative flex-shrink-0" ref={menuRef}>
              <Button
                variant="accent"
                size="sm"
                onClick={() => {
                  setShowExportMenu(!showExportMenu)
                  setShowActionsMenu(false)
                }}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="font-medium text-xs px-2 py-1.5 whitespace-nowrap"
              >
                <span className="hidden lg:inline">Export</span>
                <span className="lg:hidden">Exp</span>
              </Button>
              {showExportMenu && (
                <div 
                  className="absolute right-0 mt-2 w-64 rounded-xl shadow-2xl border-2 py-2 z-50 animate-fade-in"
                  style={{
                    backgroundColor: 'var(--card-bg-solid)',
                    borderColor: 'var(--card-border)',
                  }}
                >
                  <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--card-border)' }}>
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                      Exports
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      onExportPDF()
                      setShowExportMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                    style={{ color: 'var(--card-text)' }}
                  >
                    <FileText className="w-4 h-4" />
                    <span>PDF Hebdomadaire</span>
                  </button>
                  {onExportDayPDF && (viewMode === "day" || viewMode === "week") && (
                    <button
                      onClick={() => {
                        onExportDayPDF()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 border-t hover:bg-surface-hover transition-colors font-medium"
                      style={{ 
                        color: 'var(--card-text)',
                        borderColor: 'var(--card-border)',
                      }}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>PDF {selectedDay || "Journalier"}</span>
                    </button>
                  )}
                  {onExportCSV && (
                    <button
                      onClick={() => {
                        onExportCSV()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                      style={{ color: 'var(--card-text)' }}
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Export CSV</span>
                    </button>
                  )}
                  {onExportJSON && (
                    <button
                      onClick={() => {
                        onExportJSON()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                      style={{ color: 'var(--card-text)' }}
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Export JSON</span>
                    </button>
                  )}
                  {onExportEPG && (
                    <button
                      onClick={() => {
                        onExportEPG()
                        setShowExportMenu(false)
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 border-t hover:bg-surface-hover transition-colors font-medium"
                      style={{ 
                        color: 'var(--card-text)',
                        borderColor: 'var(--card-border)',
                      }}
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Export EPG (vMix)</span>
                    </button>
                  )}
                  {onImportJSON && (
                    <>
                      <div className="px-3 py-2 border-t mt-1" style={{ borderColor: 'var(--card-border)' }}>
                        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                          Import
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          onImportJSON()
                          setShowExportMenu(false)
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                        style={{ color: 'var(--card-text)' }}
                      >
                        <Upload className="w-4 h-4" />
                        <span>Importer JSON</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Groupe : Actions rapides - Version compacte */}
            <div className="flex items-center gap-0.5 border-l pl-1 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={onSaveCloud}
                leftIcon={<Save className="w-3 h-3" />}
                className="font-medium text-xs px-1.5 py-1 whitespace-nowrap"
                title="Sauvegarder dans le cloud"
              >
                <span className="hidden lg:inline">Save</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSync}
                leftIcon={<RefreshCw className="w-3 h-3" />}
                className="font-medium text-xs px-1.5 py-1 whitespace-nowrap"
                title="Synchroniser"
              >
                <span className="hidden lg:inline">Sync</span>
              </Button>
            </div>

            {/* Sélecteur de mode UI - Version compacte */}
            <div className="flex-shrink-0">
              <UIModeSelector />
            </div>

            {/* Groupe : Paramètres - Version compacte */}
            <div className="flex items-center gap-0.5 border-l pl-1 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
              <Button
                variant="ghost"
                size="sm"
                onClick={onThemeToggle}
                leftIcon={theme === 'dark' ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
                className="font-medium text-xs px-1.5 py-1 whitespace-nowrap"
                title={`Passer en mode ${theme === 'dark' ? 'clair' : 'sombre'}`}
              >
                <span className="hidden lg:inline">{theme === 'dark' ? '☀️' : '🌙'}</span>
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={onLogout}
                leftIcon={<LogOut className="w-3 h-3" />}
                className="font-medium text-xs px-1.5 py-1 whitespace-nowrap"
                title="Se déconnecter"
              >
                <span className="hidden lg:inline">Exit</span>
              </Button>
            </div>
          </div>

          {/* Actions mobiles - Menu hamburger */}
          <div className="md:hidden flex items-center gap-2">
            {/* Bouton principal mobile */}
            <Button
              variant="primary"
              size="sm"
              onClick={onAddProgram}
              leftIcon={<Plus className="w-5 h-5" />}
              className="font-bold px-3 py-2"
            >
              <span className="hidden sm:inline">Nouveau</span>
            </Button>

            {/* Menu actions mobiles */}
            <div className="relative" ref={actionsMenuRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowActionsMenu(!showActionsMenu)
                  setShowExportMenu(false)
                }}
                leftIcon={showActionsMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                className="px-3"
              />
              {showActionsMenu && (
                <div 
                  className="absolute right-0 mt-2 w-56 rounded-xl shadow-2xl border-2 py-2 z-50 animate-fade-in"
                  style={{
                    backgroundColor: 'var(--card-bg-solid)',
                    borderColor: 'var(--card-border)',
                  }}
                >
                  <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--card-border)' }}>
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                      Actions
                    </span>
                  </div>
                  
                  <button
                    onClick={() => {
                      onSaveCloud()
                      setShowActionsMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                    style={{ color: 'var(--card-text)' }}
                  >
                    <Save className="w-4 h-4" />
                    <span>Sauvegarder</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      onSync()
                      setShowActionsMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                    style={{ color: 'var(--card-text)' }}
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Synchroniser</span>
                  </button>

                  <div className="px-3 py-2 border-t mt-1" style={{ borderColor: 'var(--card-border)' }}>
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                      Exports
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      onExportPDF()
                      setShowActionsMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                    style={{ color: 'var(--card-text)' }}
                  >
                    <FileText className="w-4 h-4" />
                    <span>PDF Hebdomadaire</span>
                  </button>
                  
                  {onExportDayPDF && (viewMode === "day" || viewMode === "week") && (
                    <button
                      onClick={() => {
                        onExportDayPDF()
                        setShowActionsMenu(false)
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                      style={{ color: 'var(--card-text)' }}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>PDF {selectedDay || "Journalier"}</span>
                    </button>
                  )}

                  {onImportJSON && (
                    <>
                      <div className="px-3 py-2 border-t mt-1" style={{ borderColor: 'var(--card-border)' }}>
                        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                          Import
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          onImportJSON()
                          setShowActionsMenu(false)
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                        style={{ color: 'var(--card-text)' }}
                      >
                        <Upload className="w-4 h-4" />
                        <span>Importer JSON</span>
                      </button>
                    </>
                  )}

                  <div className="px-3 py-2 border-t mt-1" style={{ borderColor: 'var(--card-border)' }}>
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                      Paramètres
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      onThemeToggle()
                      setShowActionsMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-surface-hover transition-colors font-medium"
                    style={{ color: 'var(--card-text)' }}
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    <span>{theme === 'dark' ? 'Mode clair' : 'Mode sombre'}</span>
                  </button>

                  <button
                    onClick={() => {
                      onLogout()
                      setShowActionsMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors font-medium text-red-600 dark:text-red-400"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Déconnexion</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header

