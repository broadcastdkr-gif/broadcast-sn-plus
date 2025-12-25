import React, { useEffect, useState } from 'react'

// ----------------------
// 🧩 Types
// ----------------------

interface AnalyticsEvent {
  id: string
  type: string
  createdAt?: {
    toDate?: () => Date
  }
  payload?: Record<string, unknown>
}

interface AnalyticsEventsProps {
  uid: string | null
  open: boolean
  onClose: () => void
}

// ----------------------
// 📊 Composant principal
// ----------------------

const AnalyticsEvents: React.FC<AnalyticsEventsProps> = ({ uid, open, onClose }) => {
  const [events, setEvents] = useState<AnalyticsEvent[] | null>(null)

  useEffect(() => {
    if (!open || !uid) return
    let mounted = true

    ;(async () => {
      try {
        const m = await import('./lib/firebase.js')
        const raw: any = await m.getRecentAnalytics(uid, 100)
        const items: AnalyticsEvent[] = Array.isArray(raw)
          ? raw.map((r) => ({ id: String(r.id || r._id || ''), type: String(r.type || 'event'), createdAt: r.createdAt, payload: r.payload }))
          : []
        if (mounted) setEvents(items)
      } catch (e) {
        console.error('Erreur lors du chargement des analytics :', e)
        if (mounted) setEvents([])
      }
    })()

    return () => {
      mounted = false
    }
  }, [open, uid])

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 max-w-3xl w-full shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-slate-900">
            Événements analytiques récents
          </h3>
          <button className="btn btn-sm btn-outline" onClick={onClose}>
            Fermer
          </button>
        </div>

        <div className="space-y-2 max-h-[60vh] overflow-auto">
          {events === null ? (
            <div className="text-sm text-slate-500">Chargement…</div>
          ) : events.length === 0 ? (
            <div className="text-sm text-slate-500">Aucun événement</div>
          ) : (
            events.map((ev) => {
              const dateString =
                ev.createdAt?.toDate?.().toLocaleString?.() ?? ''
              return (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-200 p-3 bg-slate-50"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-slate-900">
                      {ev.type}
                    </div>
                    <div className="text-xs text-slate-500">{dateString}</div>
                  </div>
                  <pre
                    className="text-xs text-slate-600 mt-1 overflow-auto"
                    style={{ whiteSpace: 'pre-wrap' }}
                  >
                    {JSON.stringify(ev.payload ?? {}, null, 2)}
                  </pre>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export default AnalyticsEvents