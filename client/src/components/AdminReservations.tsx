import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatDate, formatTime, todayIso } from '../format'
import { inputClass } from '../ui'
import type { AdminReservation, Reservation } from '../types'

const badgeClass: Record<Reservation['status'], string> = {
  Confirmed: 'bg-available/15 text-available',
  Completed: 'bg-white/10 text-muted',
  Cancelled: 'bg-booked/15 text-booked',
}

export default function AdminReservations({ restaurantId }: { restaurantId: number }) {
  const [date, setDate] = useState(todayIso())
  const [items, setItems] = useState<AdminReservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    api<AdminReservation[]>(`/api/admin/reservations?restaurantId=${restaurantId}&date=${date}`)
      .then(setItems)
      .catch((error) => setError(error instanceof Error ? error.message : 'Something went wrong'))
      .finally(() => setLoading(false))
  }, [date, restaurantId])

  async function handleCancel(reservation: AdminReservation) {
    if (!window.confirm(`Cancel ${reservation.referenceCode} for ${reservation.guestName}?`)) return

    setBusyId(reservation.id)
    setError('')
    try {
      const updated = await api<Reservation>(`/api/reservations/${reservation.id}/cancel`, { method: 'POST' })
      setItems((list) => list.map((item) => item.id === updated.id
        ? { ...item, status: updated.status, canCancel: updated.canCancel }
        : item))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusyId(null)
    }
  }

  const active = items.filter((reservation) => reservation.status !== 'Cancelled')
  const covers = active.reduce((sum, reservation) => sum + reservation.partySize, 0)
  const cancelled = items.length - active.length
  const stats = [
    { label: 'Bookings', value: active.length },
    { label: 'Guests expected', value: covers },
    { label: 'Cancelled', value: cancelled },
  ]

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <label className="mb-1 block text-sm text-muted">Date</label>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={`${inputClass} w-auto`} />
        </div>
        <p className="text-sm text-muted">{formatDate(date)}</p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-panel p-5">
            <p className="text-xs uppercase tracking-wide text-muted">{stat.label}</p>
            <p className="mt-1 font-display text-3xl font-bold text-brand">{stat.value}</p>
          </div>
        ))}
      </div>

      {error && <p className="mt-6 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
      {loading && <p className="mt-6 text-muted">Loading...</p>}
      {!loading && items.length === 0 && <p className="mt-6 text-muted">No reservations on this day.</p>}

      {items.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-panel">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="p-4">Time</th>
                <th className="p-4">Table</th>
                <th className="p-4">Guest</th>
                <th className="p-4">Party</th>
                <th className="p-4">Status</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((reservation) => (
                <tr key={reservation.id} className="border-b border-white/5 last:border-0">
                  <td className="p-4 font-medium">{formatTime(reservation.startTime)}</td>
                  <td className="p-4">{reservation.tableNumber} <span className="text-muted">({reservation.tableLocation})</span></td>
                  <td className="p-4">
                    <div>{reservation.guestName}</div>
                    <div className="text-xs text-muted">{reservation.guestPhone} · {reservation.referenceCode}</div>
                    {reservation.specialRequests && <div className="text-xs text-muted">Note: {reservation.specialRequests}</div>}
                  </td>
                  <td className="p-4">{reservation.partySize}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClass[reservation.status]}`}>
                      {reservation.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {reservation.canCancel && (
                      <button onClick={() => handleCancel(reservation)} disabled={busyId === reservation.id} className="text-booked hover:underline disabled:opacity-50">
                        {busyId === reservation.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
