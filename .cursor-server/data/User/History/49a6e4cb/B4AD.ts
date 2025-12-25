import { DAYS } from '../legacy/config'

interface Program {
  id: string
  title: string
  category: string
  typeDiffusion?: string
  start: string
  end?: string
  duration: number
  description?: string
  days: string[]
}

/**
 * Export des programmes en CSV
 */
export function exportToCSV(programs: Program[]): void {
  const headers = ['Jour', 'Heure Début', 'Heure Fin', 'Titre', 'Catégorie', 'Type', 'Durée (min)', 'Description']
  
  const rows = programs.flatMap((program) => {
    const days = Array.isArray(program.days) ? program.days : []
    if (days.length === 0) days.push('—')
    
    return days.map((day) => [
      day,
      program.start || '',
      program.end || '',
      program.title || '',
      program.category || '',
      program.typeDiffusion || '',
      program.duration?.toString() || '',
      (program.description || '').replace(/\n/g, ' '),
    ])
  })

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n')

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `grille-programmes-${new Date().toISOString().split('T')[0]}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Export des programmes en JSON
 */
export function exportToJSON(programs: Program[]): void {
  const data = {
    exportDate: new Date().toISOString(),
    version: '2.1',
    totalPrograms: programs.length,
    programs: programs.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      typeDiffusion: p.typeDiffusion,
      start: p.start,
      end: p.end,
      duration: p.duration,
      description: p.description,
      days: p.days,
    })),
  }

  const jsonContent = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `grille-programmes-${new Date().toISOString().split('T')[0]}.json`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Import de programmes depuis JSON
 */
export function importFromJSON(file: File): Promise<Program[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const data = JSON.parse(content)
        const programs = Array.isArray(data.programs) ? data.programs : Array.isArray(data) ? data : []
        resolve(programs as Program[])
      } catch (error) {
        reject(new Error('Fichier JSON invalide'))
      }
    }
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier'))
    reader.readAsText(file)
  })
}

