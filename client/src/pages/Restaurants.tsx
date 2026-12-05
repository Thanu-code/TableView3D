import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { formatTime } from '../format'
import { inputClass } from '../ui'
import type { Restaurant } from '../types'

export default function Restaurants() {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const handle = setTimeout(() => {
      setLoading(true)
      setError('')
      api<Restaurant[]>(`/api/restaurants?q=${encodeURIComponent(query)}`)
        .then(setItems)
        .catch((requestError) =>
          setError(requestError instanceof Error ? requestError.message : 'Something went wrong'),
        )
        .finally(() => setLoading(false))
    }, 250)

    return () => clearTimeout(handle)
  }, [query])

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Choose a restaurant</h1>
      <p className="mt-1 text-muted">Pick where you want to eat, then pick your exact table.</p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name, cuisine or city"
        className={`${inputClass} mt-6 max-w-md`}
      />

      {error && <p className="mt-6 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
      {loading && <p className="mt-6 text-muted">Loading...</p>}
      {!loading && !error && items.length === 0 && (
        <p className="mt-6 text-muted">No restaurants match your search.</p>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((restaurant) => (
          <Link
            key={restaurant.id}
            to={`/restaurants/${restaurant.id}`}
            className="group overflow-hidden rounded-2xl bg-panel transition hover:-translate-y-1 hover:ring-1 hover:ring-brand"
          >
            {restaurant.imageUrl ? (
              <img src={restaurant.imageUrl} alt={restaurant.name} className="h-40 w-full object-cover" />
            ) : (
              <div className="flex h-40 items-center justify-center bg-gradient-to-br from-brand/30 to-surface font-display text-5xl font-bold text-brand">
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div className="p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-semibold group-hover:text-brand">
                  {restaurant.name}
                </h2>
                {restaurant.modelUrl && (
                  <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">
                    3D
                  </span>
                )}
              </div>
              <p className="text-sm text-muted">{restaurant.cuisine} · {restaurant.city}</p>
              <p className="mt-3 line-clamp-2 text-sm text-muted">{restaurant.description}</p>
              <p className="mt-3 text-xs text-muted">
                {formatTime(restaurant.opensAt)} – {formatTime(restaurant.closesAt)} ·{' '}
                {restaurant.tableCount} tables · up to {restaurant.maxSeats} guests
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
