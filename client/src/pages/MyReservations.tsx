import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { formatDate, formatTime } from '../format'
import { primaryButton } from '../ui'
import type { Reservation } from '../types'

type Status = Reservation['status']

const TABS: { key: Status; label: string }[] = [
  { key: 'Confirmed', label: 'Upcoming' },
  { key: 'Completed', label: 'Past' },
  { key: 'Cancelled', label: 'Cancelled' },
]

const badgeClass: Record<Status, string> = {
  Confirmed: 'bg-available/15 text-available',
  Completed: 'bg-white/10 text-muted',
  Cancelled: 'bg-booked/15 text-booked',
}

export default function MyReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [tab, setTab] = useState<Status>('Confirmed')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    api<Reservation[]>('/api/reservations/mine')
      .then(setReservations)
      .catch((err) => setError(err instanceof Error ? err.message : 'Something went wrong'))
      .finally(() => setLoading(false))
  }, [])

  async function handleCancel(reservation: Reservation) {
    const confirmed = window.confirm(
      `Cancel your reservation at ${reservation.restaurantName} (Table ${reservation.tableNumber}) on ${formatDate(reservation.date)}?`,
    )
    if (!confirmed) return

    setBusyId(reservation.id)
    setError('')
    try {
      const updated = await api<Reservation>(`/api/reservations/${reservation.id}/cancel`, { method: 'POST' })
      setReservations((list) => list.map((item) => (item.id === updated.id ? updated : item)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusyId(null)
    }
  }

  const visible = reservations
    .filter((reservation) => reservation.status === tab)
    .sort((a, b) => {
      const keyA = a.date + a.startTime
      const keyB = b.date + b.startTime
      return tab === 'Confirmed' ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA)
    })

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">My reservations</h1>
        <Link to="/restaurants" className={primaryButton}>Book a table</Link>
      </div>

      <div className="mt-6 inline-flex rounded-xl bg-panel p-1">
        {TABS.map(({ key, label }) => {
          const count = reservations.filter((reservation) => reservation.status === key).length
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === key ? 'bg-panel-high text-brand' : 'text-muted hover:text-ink'
              }`}
            >
              {label} <span className="ml-1 text-xs opacity-70">{count}</span>
            </button>
          )
        })}
      </div>

      {error && <p className="mt-6 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
      {loading && <p className="mt-6 text-muted">Loading...</p>}

      {!loading && visible.length === 0 && (
        <p className="mt-8 text-muted">
          Nothing here yet.{' '}
          {tab === 'Confirmed' && <Link to="/restaurants" className="text-brand hover:underline">Find a table</Link>}
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {visible.map((reservation) => (
          <li key={reservation.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-panel p-5">
            <div>
              <p className="text-xs tracking-wide text-muted">Ref {reservation.referenceCode}</p>
              <h2 className="mt-1 font-display text-lg font-semibold">
                {formatDate(reservation.date)} · {formatTime(reservation.startTime)}
              </h2>
              <p className="text-sm text-ink">{reservation.restaurantName}</p>
              <p className="text-sm text-muted">
                Table {reservation.tableNumber} ({reservation.tableLocation}) · {reservation.partySize}{' '}
                {reservation.partySize === 1 ? 'guest' : 'guests'}
              </p>
              {reservation.specialRequests && <p className="mt-1 text-sm text-muted">Note: {reservation.specialRequests}</p>}
            </div>

            <div className="flex flex-col items-end gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClass[reservation.status]}`}>
                {reservation.status}
              </span>
              {reservation.canCancel && (
                <button
                  onClick={() => handleCancel(reservation)}
                  disabled={busyId === reservation.id}
                  className="text-sm text-booked hover:underline disabled:opacity-50"
                >
                  {busyId === reservation.id ? 'Cancelling...' : 'Cancel reservation'}
                </button>
              )}
              <Link to={`/reservations/${reservation.id}`} className="text-sm text-brand hover:underline">View details</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
