import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import MobileTodayView from '../MobileTodayView'
import type { Program } from '../../AppModernV3'

// Mock axios
vi.mock('axios')
const mockedAxios = axios as any

// Mock getApiBaseURL
vi.mock('../../../lib/api', () => ({
  getApiBaseURL: () => '/api',
}))

describe('MobileTodayView', () => {
  const mockPrograms: Program[] = [
    {
      id: '1',
      title: 'Programme ON AIR',
      start: '18:00',
      end: '19:00',
      duration: 60,
      days: ['Lundi'],
      category: 'Religieux',
      type: 'LIVE',
      opStatus: 'ON_AIR',
    },
    {
      id: '2',
      title: 'Programme Suivant',
      start: '19:00',
      end: '20:00',
      duration: 60,
      days: ['Lundi'],
      category: 'Information',
      type: 'REPLAY',
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    // Mock localStorage
    Storage.prototype.getItem = vi.fn(() => 'mock-token')
  })

  it('affiche le header avec le titre', () => {
    mockedAxios.get.mockResolvedValue({ data: {} })

    render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    expect(screen.getByText(/GrilleTV Pro/i)).toBeInTheDocument()
  })

  it('charge les données depuis l\'API broadcast/now', async () => {
    mockedAxios.get.mockResolvedValue({
      data: {
        program: mockPrograms[0],
      },
    })

    render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    await waitFor(() => {
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('/v3/broadcast/now'),
        expect.any(Object)
      )
    })
  })

  it('charge les données depuis l\'API broadcast/next', async () => {
    mockedAxios.get.mockResolvedValue({
      data: {
        program: mockPrograms[1],
      },
    })

    render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    await waitFor(() => {
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('/v3/broadcast/next'),
        expect.any(Object)
      )
    })
  })

  it('affiche le programme ON AIR si disponible', async () => {
    mockedAxios.get
      .mockResolvedValueOnce({ data: { program: mockPrograms[0] } })
      .mockResolvedValueOnce({ data: { program: mockPrograms[1] } })
      .mockResolvedValueOnce({ data: { programs: mockPrograms } })

    render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    await waitFor(() => {
      const onAirElements = screen.getAllByText('Programme ON AIR')
      expect(onAirElements.length).toBeGreaterThan(0)
    })
  })

  it('affiche la section "À Suivre" si un programme suivant existe', async () => {
    mockedAxios.get
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: { program: mockPrograms[1] } })
      .mockResolvedValueOnce({ data: { programs: mockPrograms } })

    render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    await waitFor(() => {
      const suivreElements = screen.getAllByText(/À Suivre|Prochain programme/i)
      expect(suivreElements.length).toBeGreaterThan(0)
    })
  })

  it('applique les styles broadcast (couleurs)', () => {
    mockedAxios.get.mockResolvedValue({ data: {} })

    const { container } = render(
      <MobileTodayView
        programs={mockPrograms}
        currentDay="Lundi"
      />
    )

    const view = container.firstChild as HTMLElement
    expect(view).toHaveStyle({ backgroundColor: '#0B1220' })
  })
})

