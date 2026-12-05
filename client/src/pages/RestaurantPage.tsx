import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { formatDate, formatTime, timeSlotsFor, todayIso } from '../format'
import { inputClass, primaryButton } from '../ui'
import type { Restaurant, TableAvailability } from '../types'
import FloorPlan3D from '../components/FloorPlan3D'

export default function RestaurantPage() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const date = params.get('date')
  const time = params.get('time')
  const partySize = Number(params.get('partySize') ?? 2)

  const [restaurantResult, setRestaurantResult] = useState<{
    id: string
    restaurant?: Restaurant
    notFound?: boolean
    error?: string
  } | null>(null)
  const [formDate, setFormDate] = useState(date ?? todayIso())
  const [formTime, setFormTime] = useState(time ?? '')
  const [formParty, setFormParty] = useState(partySize)
  const [availability, setAvailability] = useState<{
    key: string
    tables?: TableAvailability[]
    error?: string
  } | null>(null)
  const [view, setView] = useState<'3d' | 'list'>('3d')
  const [selection, setSelection] = useState<{ key: string; id: number } | null>(null)

  useEffect(() => {
    let active = true

    if (!id) {
      return
    }

    api<Restaurant>(`/api/restaurants/${id}`)
      .then((item) => {
        if (active) setRestaurantResult({ id, restaurant: item })
      })
      .catch((requestError: unknown) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 404) {
          setRestaurantResult({ id, notFound: true })
        } else {
          setRestaurantResult({
            id,
            error: requestError instanceof Error ? requestError.message : 'Something went wrong',
          })
        }
      })

    return () => {
      active = false
    }
  }, [id])

  const currentRestaurantResult = restaurantResult?.id === id ? restaurantResult : null
  const restaurant = currentRestaurantResult?.restaurant ?? null
  const notFound = currentRestaurantResult?.notFound === true
  const restaurantError = currentRestaurantResult?.error ?? ''
  const allSlots = restaurant ? timeSlotsFor(restaurant.opensAt, restaurant.closesAt) : []
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  const nowText = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const slots = formDate === todayIso() ? allSlots.filter((slot) => slot > nowText) : allSlots
  const selectedTime = slots.includes(formTime)
    ? formTime
    : slots.includes('19:00')
      ? '19:00'
      : slots[0] ?? ''

  const queryKey = id && date && time ? `${id}|${date}|${time}|${partySize}` : null

  useEffect(() => {
    if (!id || !date || !time || !queryKey) return
    let active = true
    api<TableAvailability[]>(
      `/api/tables/availability?restaurantId=${encodeURIComponent(id)}&date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}&partySize=${partySize}`,
    )
      .then((tables) => {
        if (active) setAvailability({ key: queryKey, tables })
      })
      .catch((requestError: unknown) => {
        if (active) {
          setAvailability({
            key: queryKey,
            error: requestError instanceof Error ? requestError.message : 'Something went wrong',
          })
        }
      })

    return () => {
      active = false
    }
  }, [id, date, time, partySize, queryKey])

  const currentAvailability = availability?.key === queryKey ? availability : null
  const results = currentAvailability?.tables ?? []
  const loading = Boolean(queryKey && !currentAvailability)
  const error = currentAvailability?.error ?? ''
  const selectedTableId = selection?.key === queryKey ? selection.id : null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setParams({ date: formDate, time: selectedTime, partySize: String(formParty) })
  }

  if (notFound) {
    return (
      <p className="text-muted">
        Restaurant not found.{' '}
        <Link to="/restaurants" className="text-brand hover:underline">See all restaurants</Link>
      </p>
    )
  }
  if (restaurantError) return <p className="text-booked">{restaurantError}</p>
  if (!restaurant) return <p className="text-muted">Loading...</p>

  const bookLink = (tableId: number) =>
    `/book?restaurantId=${restaurant.id}&tableId=${tableId}&date=${date}&time=${time}&partySize=${partySize}`

  return (
    <div>
      <Link to="/restaurants" className="text-sm text-muted hover:text-brand">← All restaurants</Link>

      <header className="mt-3">
        {restaurant.imageUrl && (
          <img
            src={restaurant.imageUrl}
            alt={restaurant.name}
            className="mb-5 h-48 w-full rounded-2xl object-cover sm:h-64"
          />
        )}
        <h1 className="font-display text-3xl font-bold">{restaurant.name}</h1>
        <p className="mt-1 text-muted">{restaurant.cuisine} · {restaurant.address}</p>
        <p className="mt-3 max-w-2xl text-sm text-muted">{restaurant.description}</p>
        <p className="mt-2 text-xs text-muted">
          Open {formatTime(restaurant.opensAt)} – {formatTime(restaurant.closesAt)}
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6 rounded-2xl bg-panel p-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Date</label>
            <input
              type="date"
              required
              min={todayIso()}
              value={formDate}
              onChange={(event) => setFormDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-muted">Guests</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFormParty(Math.max(1, formParty - 1))}
                className="h-10 w-10 rounded-full border border-white/10 text-xl hover:border-brand"
              >
                -
              </button>
              <span className="w-8 text-center text-lg font-semibold">{formParty}</span>
              <button
                type="button"
                onClick={() => setFormParty(Math.min(12, formParty + 1))}
                className="h-10 w-10 rounded-full border border-white/10 text-xl hover:border-brand"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm text-muted">Time</label>
          {slots.length === 0 ? (
            <p className="text-sm text-muted">No more time slots today. Pick another date.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setFormTime(slot)}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                    selectedTime === slot
                      ? 'border-brand bg-brand text-surface'
                      : 'border-white/10 text-ink hover:border-brand'
                  }`}
                >
                  {formatTime(slot)}
                </button>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={slots.length === 0} className={primaryButton}>Find tables</button>
      </form>

      {error && <p className="mt-6 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
      {loading && <p className="mt-6 text-muted">Checking availability...</p>}

      {date && time && !loading && !error && (
        <section className="mt-8">
          <p className="text-muted">
            Tables for <span className="text-ink">{formatDate(date)}</span> at{' '}
            <span className="text-ink">{formatTime(time)}</span>, {partySize}{' '}
            {partySize === 1 ? 'guest' : 'guests'}
          </p>

          <div className="mt-3 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-available" /> Available</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-booked" /> Booked</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-muted" /> Too small</span>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="inline-flex rounded-xl bg-panel p-1">
              <button
                type="button"
                onClick={() => setView('3d')}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  view === '3d' ? 'bg-panel-high text-brand' : 'text-muted'
                }`}
              >
                3D floor plan
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  view === 'list' ? 'bg-panel-high text-brand' : 'text-muted'
                }`}
              >
                List
              </button>
            </div>
            {view === '3d' && <span className="text-xs text-muted">Drag to rotate · Scroll to zoom</span>}
          </div>

          {view === '3d' ? (
            <div className="mt-4">
              <FloorPlan3D
                key={restaurant.id}
                tables={results}
                selectedId={selectedTableId}
                onSelect={(id) => {
                  if (queryKey) setSelection({ key: queryKey, id })
                }}
                modelUrl={restaurant.modelUrl}
              />
              {selectedTableId !== null && (() => {
                const table = results.find((item) => item.id === selectedTableId)
                if (!table) return null
                return (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-panel p-4">
                    <div>
                      <div className="font-display text-lg font-semibold">Table {table.number}</div>
                      <div className="text-sm text-muted">{table.seats} seats · {table.location}</div>
                    </div>
                    <Link to={bookLink(table.id)} className={`${primaryButton} text-sm`}>
                      Continue
                    </Link>
                  </div>
                )
              })()}
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {results.map((table) => (
                <li key={table.id} className="flex items-center justify-between rounded-xl bg-panel p-4">
                  <div className="flex items-center gap-3">
                    <i className={`h-3 w-3 rounded-full ${
                      table.isAvailable ? 'bg-available' : table.isBooked ? 'bg-booked' : 'bg-muted'
                    }`} />
                    <div>
                      <div className="font-display text-lg font-semibold">Table {table.number}</div>
                      <div className="text-sm text-muted">{table.seats} seats · {table.location}</div>
                    </div>
                  </div>

                  {table.isAvailable ? (
                    <Link to={bookLink(table.id)} className={`${primaryButton} text-sm`}>
                      Book
                    </Link>
                  ) : (
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      table.isBooked ? 'bg-booked/15 text-booked' : 'bg-white/10 text-muted'
                    }`}>
                      {table.isBooked ? 'Booked' : 'Too small'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
