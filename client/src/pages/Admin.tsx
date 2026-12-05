import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import AdminReservations from '../components/AdminReservations'
import AdminRestaurantForm from '../components/AdminRestaurantForm'
import AdminTables from '../components/AdminTables'
import { inputClass } from '../ui'
import type { Restaurant } from '../types'

const TABS = ['Reservations', 'Tables', 'Details'] as const

export default function Admin() {
  const { user } = useAuth()
  const isPlatformAdmin = !!user?.roles.includes('Admin')

  const [tab, setTab] = useState<(typeof TABS)[number]>('Reservations')
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [restaurantId, setRestaurantId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Restaurant[]>('/api/admin/restaurants')
      .then((items) => {
        setRestaurants(items)
        setRestaurantId(items[0]?.id ?? null)
      })
      .catch((requestError) =>
        setError(requestError instanceof Error ? requestError.message : 'Something went wrong'),
      )
      .finally(() => setLoading(false))
  }, [])

  const current = restaurants.find((restaurant) => restaurant.id === restaurantId) ?? null

  function handleCreated(created: Restaurant) {
    setRestaurants((list) => [...list, created])
    setRestaurantId(created.id)
    setCreating(false)
    setTab('Tables')
  }

  function handleUpdated(updated: Restaurant) {
    setRestaurants((list) => list.map((restaurant) =>
      restaurant.id === updated.id ? updated : restaurant,
    ))
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Admin</h1>
        {isPlatformAdmin && !creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold hover:border-brand"
          >
            + New restaurant
          </button>
        )}
      </div>

      {loading && <p className="mt-4 text-muted">Loading restaurants...</p>}
      {error && <p className="mt-4 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}

      {creating && (
        <div className="mt-6">
          <AdminRestaurantForm
            restaurant={null}
            isPlatformAdmin={isPlatformAdmin}
            onSaved={handleCreated}
            onCancel={() => setCreating(false)}
          />
        </div>
      )}

      {!creating && !loading && !error && restaurants.length === 0 && (
        <p className="mt-4 text-muted">No restaurants are assigned to your account.</p>
      )}

      {!creating && !loading && restaurants.length > 0 && (
        <>
          <div className="mt-6 max-w-sm">
            <label htmlFor="admin-restaurant" className="mb-1 block text-sm text-muted">
              Restaurant
            </label>
            <select
              id="admin-restaurant"
              value={restaurantId ?? ''}
              onChange={(event) => setRestaurantId(Number(event.target.value))}
              className={inputClass}
            >
              {restaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {restaurant.name}{restaurant.isActive ? '' : ' (hidden)'}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-8 mt-6 inline-flex rounded-xl bg-panel p-1">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  tab === item ? 'bg-panel-high text-brand' : 'text-muted hover:text-ink'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {restaurantId !== null && tab === 'Reservations' && (
            <AdminReservations restaurantId={restaurantId} />
          )}
          {restaurantId !== null && tab === 'Tables' && <AdminTables restaurantId={restaurantId} />}
          {current && tab === 'Details' && (
            <AdminRestaurantForm
              key={current.id}
              restaurant={current}
              isPlatformAdmin={isPlatformAdmin}
              onSaved={handleUpdated}
            />
          )}
        </>
      )}
    </div>
  )
}
