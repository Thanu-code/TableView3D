import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { formatDate, formatTime } from '../format'
import { inputClass, primaryButton } from '../ui'
import type { Reservation, Restaurant, Table } from '../types'

export default function Book() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const tableId = Number(params.get('tableId'))
  const restaurantId = Number(params.get('restaurantId'))
  const date = params.get('date') ?? ''
  const time = params.get('time') ?? ''
  const partySize = Number(params.get('partySize') ?? 2)

  const [table, setTable] = useState<Table | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!Number.isInteger(restaurantId) || restaurantId < 1) {
      setTable(null)
      setRestaurant(null)
      return
    }

    api<Table[]>(`/api/tables?restaurantId=${restaurantId}`)
      .then((tables) => setTable(tables.find((item) => item.id === tableId) ?? null))
      .catch(() => setTable(null))
    api<Restaurant>(`/api/restaurants/${restaurantId}`)
      .then(setRestaurant)
      .catch(() => setRestaurant(null))
  }, [tableId, restaurantId])

  const searchLink = `/restaurants/${restaurantId}?date=${date}&time=${time}&partySize=${partySize}`

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const reservation = await api<Reservation>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          tableId,
          date,
          time: time.length === 5 ? `${time}:00` : time,
          partySize,
          guestName,
          guestPhone,
          specialRequests: specialRequests || null,
        }),
      })
      navigate(`/reservations/${reservation.id}`, { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  if (!tableId || !restaurantId || !date || !time) {
    return <p className="text-muted">Nothing to book yet. <Link to="/restaurants" className="text-brand hover:underline">Browse restaurants</Link>.</p>
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Confirm your reservation</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-5">
        <aside className="h-fit rounded-2xl bg-panel p-6 md:col-span-2">
          {restaurant && (
            <div className="mb-5 border-b border-white/10 pb-5">
              <p className="font-display text-lg font-semibold">{restaurant.name}</p>
              <p className="text-sm text-muted">{restaurant.address}</p>
            </div>
          )}
          <p className="text-xs uppercase tracking-wide text-muted">Your table</p>
          <p className="mt-1 font-display text-2xl font-bold text-brand">{table ? `Table ${table.number}` : '...'}</p>
          {table && <p className="text-sm text-muted">{table.location} · seats {table.seats}</p>}

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Date</dt><dd>{formatDate(date)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Time</dt><dd>{formatTime(time)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Guests</dt><dd>{partySize}</dd></div>
          </dl>

          <Link to={searchLink} className="mt-5 inline-block text-sm text-brand hover:underline">Change table or time</Link>
        </aside>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-panel p-6 md:col-span-3">
          {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error} <Link to={searchLink} className="underline">Choose another table</Link></p>}

          <div>
            <label className="mb-1 block text-sm text-muted">Full name</label>
            <input required maxLength={100} value={guestName} onChange={(event) => setGuestName(event.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Mobile number</label>
            <input required type="tel" maxLength={20} value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Special requests (optional)</label>
            <textarea rows={3} maxLength={300} value={specialRequests} onChange={(event) => setSpecialRequests(event.target.value)} className={inputClass} />
          </div>

          <button type="submit" disabled={busy || !table} className={`${primaryButton} w-full`}>
            {busy ? 'Booking...' : 'Confirm reservation'}
          </button>
        </form>
      </div>
    </div>
  )
}
