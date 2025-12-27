import React, { useState, useEffect } from 'react'
import { Card, Button, Badge, Loading } from './ui'
import { FileText, Download, Calendar, AlertTriangle, TrendingDown, Tv, BarChart3 } from 'lucide-react'
import { exportToCSV, exportToJSON } from '../lib/export'
import { exportWeekToPdf } from '../legacy/lib/pdf'
import axios from 'axios'

interface BroadcastReport {
  gridId: string
  gridName: string
  period: { start: string; end: string }
  summary: {
    totalPrograms: number
    plannedMinutes: number
    airedMinutes: number
    complianceRate: number
    incidentsCount: number
    deviationsCount: number
    adsCount: number
    adsMissed: number
  }
  programs: Array<{
    id: string
    title: string
    planned: { start: string; end: string }
    aired?: { start: string; end: string }
    status: string
  }>
  incidents: Array<{
    id: string
    description: string
    severity: string
    time: string
  }>
  deviations: Array<{
    id: string
    type: string
    planned: { title: string }
    justification: string
  }>
  adLogs: Array<{
    id: string
    advertiser: string
    spotTitle: string
    status: string
    timePlanned: string
  }>
}

interface BroadcastReportViewProps {
  gridId: string
}

const BroadcastReportView: React.FC<BroadcastReportViewProps> = ({ gridId }) => {
  const [report, setReport] = useState<BroadcastReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    if (gridId) {
      generateReport()
    }
  }, [gridId])

  const generateReport = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }

      // Charger toutes les données
      const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
      const [gridRes, programsRes, incidentsRes, deviationsRes, adsRes] = await Promise.all([
        axios.get(`${apiBase}/v3/grids/${gridId}`, { headers }),
        axios.get(`${apiBase}/v3/grids/${gridId}/programs`, { headers }),
        axios.get(`${apiBase}/v3/grids/${gridId}/incidents`, { headers }),
        axios.get(`${apiBase}/v3/grids/${gridId}/deviations`, { headers }),
        axios.get(`${apiBase}/v3/grids/${gridId}/ads`, { headers }),
      ])

      const grid = gridRes.data
      const programs = Array.isArray(programsRes.data) ? programsRes.data : []
      const incidents = Array.isArray(incidentsRes.data) ? incidentsRes.data : []
      const deviations = Array.isArray(deviationsRes.data) ? deviationsRes.data : []
      const adLogs = Array.isArray(adsRes.data) ? adsRes.data : []

      // Calculer les statistiques
      const plannedMinutes = (Array.isArray(programs) ? programs : []).reduce((sum: number, p: any) => {
        const start = p.startTime || p.start
        const end = p.endTime || p.end
        const duration = p.durationMin || p.duration || 0
        return sum + duration
      }, 0)

      const airedMinutes = (Array.isArray(programs) ? programs : [])
        .filter((p: any) => p.opStatus === 'DONE' || p.opStatus === 'ON_AIR')
        .reduce((sum: number, p: any) => {
          const duration = p.durationMin || p.duration || 0
          return sum + duration
        }, 0)

      const complianceRate = plannedMinutes > 0 ? (airedMinutes / plannedMinutes) * 100 : 0
      const adsMissed = adLogs.filter((a: any) => a.status === 'MISSED').length

      const reportData: BroadcastReport = {
        gridId: grid.id,
        gridName: grid.name,
        period: {
          start: grid.startDate,
          end: grid.endDate,
        },
        summary: {
          totalPrograms: programs.length,
          plannedMinutes,
          airedMinutes,
          complianceRate,
          incidentsCount: incidents.length,
          deviationsCount: deviations.length,
          adsCount: adLogs.length,
          adsMissed,
        },
        programs: programs.map((p: any) => ({
          id: p.id,
          title: p.title,
          planned: {
            start: p.startTime || p.start,
            end: p.endTime || p.end,
          },
          aired: p.opStatus === 'DONE' ? { start: p.startTime || p.start, end: p.endTime || p.end } : undefined,
          status: p.opStatus || 'PLANNED',
        })),
        incidents: incidents.map((i: any) => ({
          id: i.id,
          description: i.description,
          severity: i.severity,
          time: i.time,
        })),
        deviations: deviations.map((d: any) => ({
          id: d.id,
          type: d.type,
          planned: { title: d.planned.title },
          justification: d.justification,
        })),
        adLogs: adLogs.map((a: any) => ({
          id: a.id,
          advertiser: a.advertiser,
          spotTitle: a.spotTitle,
          status: a.status,
          timePlanned: a.timePlanned,
        })),
      }

      setReport(reportData)
    } catch (error) {
      console.error('Erreur génération rapport:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = async () => {
    if (!report) return
    setGenerating(true)
    try {
      // Utiliser la fonction d'export PDF existante
      const programs = report.programs.map((p) => ({
        id: p.id,
        title: p.title,
        start: p.planned.start,
        end: p.planned.end,
        category: 'Report',
        typeDiffusion: 'REPORT',
        duration: 60,
        days: ['Lundi'],
      }))
      await exportWeekToPdf(programs as any)
    } catch (error) {
      console.error('Erreur export PDF:', error)
    } finally {
      setGenerating(false)
    }
  }

  const handleExportCSV = () => {
    if (!report) return
    const csvData = [
      ['Rapport Diffusion', report.gridName],
      ['Période', `${report.period.start} - ${report.period.end}`],
      [''],
      ['Résumé'],
      ['Total Programmes', report.summary.totalPrograms],
      ['Minutes Planifiées', report.summary.plannedMinutes],
      ['Minutes Diffusées', report.summary.airedMinutes],
      ['Taux de Conformité', `${report.summary.complianceRate.toFixed(1)}%`],
      ['Incidents', report.summary.incidentsCount],
      ['Écarts', report.summary.deviationsCount],
      ['Publicités', report.summary.adsCount],
      ['Publicités Manquées', report.summary.adsMissed],
      [''],
      ['Programmes'],
      ['Titre', 'Début Prévu', 'Fin Prévue', 'Statut'],
      ...report.programs.map((p) => [p.title, p.planned.start, p.planned.end, p.status]),
    ]

    const csvContent = csvData.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `rapport-diffusion-${report.gridId}-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h${mins > 0 ? mins : ''}`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loading size="lg" text="Génération du rapport..." />
      </div>
    )
  }

  if (!report) {
    return (
      <Card variant="elevated" className="p-12 text-center">
        <p className="text-slate-600 dark:text-slate-400">Impossible de générer le rapport</p>
      </Card>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Rapport de Diffusion</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            {report.gridName} • {new Date(report.period.start).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} -{' '}
            {new Date(report.period.end).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="accent"
            onClick={handleExportPDF}
            leftIcon={<FileText className="w-3 h-3 sm:w-4 sm:h-4" />}
            isLoading={generating}
            size="sm"
            className="flex-1 sm:flex-none"
          >
            <span className="hidden sm:inline">Export PDF</span>
            <span className="sm:hidden">PDF</span>
          </Button>
          <Button 
            variant="outline" 
            onClick={handleExportCSV} 
            leftIcon={<Download className="w-3 h-3 sm:w-4 sm:h-4" />}
            size="sm"
            className="flex-1 sm:flex-none"
          >
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </Button>
          <Button 
            variant="outline" 
            onClick={generateReport} 
            leftIcon={<BarChart3 className="w-3 h-3 sm:w-4 sm:h-4" />}
            size="sm"
            className="flex-1 sm:flex-none"
          >
            <span className="hidden sm:inline">Actualiser</span>
            <span className="sm:hidden">🔄</span>
          </Button>
        </div>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card variant="elevated" className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Programmes</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                {report.summary.totalPrograms}
              </p>
            </div>
            <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-amber-500 flex-shrink-0" />
          </div>
        </Card>

        <Card variant="elevated" className="p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Conformité</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                {report.summary.complianceRate.toFixed(1)}%
              </p>
            </div>
            <BarChart3 className="w-6 h-6 sm:w-8 sm:h-8 text-emerald-500 flex-shrink-0" />
          </div>
          <div className="mt-2 sm:mt-3 w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(report.summary.complianceRate, 100)}%` }}
            />
          </div>
        </Card>

        <Card variant="elevated" className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Incidents</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                {report.summary.incidentsCount}
              </p>
            </div>
            <AlertTriangle className="w-6 h-6 sm:w-8 sm:h-8 text-red-500 flex-shrink-0" />
          </div>
        </Card>

        <Card variant="elevated" className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Écarts</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                {report.summary.deviationsCount}
              </p>
            </div>
            <TrendingDown className="w-6 h-6 sm:w-8 sm:h-8 text-amber-500 flex-shrink-0" />
          </div>
        </Card>
      </div>

      {/* Détails */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Incidents */}
        <Card variant="elevated" className="p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
            Incidents ({report.incidents.length})
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {report.incidents.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Aucun incident</p>
            ) : (
              report.incidents.map((incident) => (
                <div key={incident.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge
                      variant={incident.severity === 'CRITICAL' ? 'error' : incident.severity === 'MEDIUM' ? 'warning' : 'info'}
                      size="sm"
                    >
                      {incident.severity}
                    </Badge>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(incident.time).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{incident.description}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Écarts */}
        <Card variant="elevated" className="p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5" />
            Écarts ({report.deviations.length})
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {report.deviations.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Aucun écart</p>
            ) : (
              report.deviations.map((deviation) => (
                <div key={deviation.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="warning" size="sm">
                      {deviation.type}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {deviation.planned.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{deviation.justification}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Publicités */}
      <Card variant="elevated" className="p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
          <Tv className="w-4 h-4 sm:w-5 sm:h-5" />
          Publicités ({report.adLogs.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {report.adLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 col-span-full">Aucune publicité</p>
          ) : (
            report.adLogs.map((ad) => (
              <div key={ad.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={ad.status === 'MISSED' ? 'error' : 'success'} size="sm">
                    {ad.status}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{ad.spotTitle}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{ad.advertiser}</p>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  )
}

export default BroadcastReportView

