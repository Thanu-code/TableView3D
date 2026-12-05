import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { formatDate, formatTime } from '../format'
import { primaryButton } from '../ui'
import type { Reservation } from '../types'

export default function Confirmation() {
  const { id } = useParams()
  const [reservation, setReservation] = useState<Reservation | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Reservation>(`/api/reservations/${id}`)
      .then(setReservation)
      .catch((error) => setError(
        error instanceof ApiError && error.status === 403
          ? "You don't have access to this reservation."
          : 'Reservation not found.',
      ))
  }, [id])

  if (error) return <p className="text-booked">{error}</p>
  if (!reservation) return <p className="text-muted">Loading...</p>

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-2xl bg-panel p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-available/15 text-2xl text-available">✓</div>
        <h1 className="font-display text-2xl font-bold">Reservation confirmed</h1>

        <p className="mt-6 text-xs uppercase tracking-wide text-muted">Booking reference</p>
        <p className="font-display text-3xl font-bold tracking-wider text-brand">{reservation.referenceCode}</p>

        <dl className="mt-6 space-y-3 border-t border-white/10 pt-6 text-left text-sm">
          <div className="flex justify-between"><dt className="text-muted">Restaurant</dt><dd>{reservation.restaurantName}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Table</dt><dd>{reservation.tableNumber} ({reservation.tableLocation})</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Date</dt><dd>{formatDate(reservation.date)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Time</dt><dd>{formatTime(reservation.startTime)} - {formatTime(reservation.endTime)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Guests</dt><dd>{reservation.partySize}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Name</dt><dd>{reservation.guestName}</dd></div>
        </dl>
      </div>

      <div className="mt-6 flex justify-center gap-4">
        <Link to="/my-reservations" className={primaryButton}>My reservations</Link>
        <Link to="/restaurants" className="rounded-xl border border-white/10 px-4 py-2 font-semibold hover:border-brand">Book another</Link>
      </div>
    </div>
  )
}
