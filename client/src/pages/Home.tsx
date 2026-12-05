import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { formatTime } from '../format'
import { primaryButton } from '../ui'
import type { Restaurant } from '../types'

const HeroScene = lazy(() => import('../components/HeroScene'))

const STEPS = [
  {
    title: 'Choose a restaurant',
    text: 'Browse places by cuisine or city and see their opening hours at a glance.',
  },
  {
    title: 'Walk the floor plan',
    text: 'Pick a date, time and party size, then tap the exact table you want in 3D.',
  },
  {
    title: 'Book in seconds',
    text: 'Confirm your details and get a reference code. Cancel any time before you arrive.',
  },
]

const FEATURES = [
  {
    title: 'See before you book',
    text: 'Every restaurant has its own 3D room: window seats, patio tables, the table by the candle.',
  },
  {
    title: 'Live availability',
    text: 'Booked tables turn red and tables too small for your group are greyed out, so there are no surprises.',
  },
  {
    title: 'No double bookings',
    text: 'Two people can never hold the same table at the same time. The database enforces it.',
  },
  {
    title: 'Built for owners',
    text: 'Restaurant owners manage their own tables, opening hours and daily reservations.',
  },
]

export default function Home() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api<Restaurant[]>('/api/restaurants')
      .then((items) => {
        if (active) setRestaurants(items)
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load restaurants.')
        }
      })

    return () => {
      active = false
    }
  }, [])

  const tableCount = restaurants.reduce((sum, restaurant) => sum + restaurant.tableCount, 0)

  return (
    <div>
      <section className="relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 opacity-60 md:opacity-100">
          <Suspense fallback={<div className="h-full w-full bg-linear-to-br from-brand/10 via-surface to-surface" />}>
            <HeroScene />
          </Suspense>
        </div>
        <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-surface via-surface/60 to-transparent md:via-surface/30" />

        <div className="relative mx-auto flex min-h-[560px] max-w-5xl items-center px-4 py-16 md:min-h-[660px]">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-panel/70 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
              <i className="h-2 w-2 rounded-full bg-available" /> Live 3D floor plans
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight sm:text-6xl">
              Pick your table,{' '}
              <span className="text-brand">not just your time.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted">
              Explore the dining room in 3D, tap the exact table you want, and reserve it in seconds.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/restaurants" className={`${primaryButton} px-6 py-3`}>Browse restaurants</Link>
              <a
                href="#how-it-works"
                className="rounded-xl border border-white/15 px-6 py-3 font-semibold hover:border-brand hover:text-brand"
              >
                How it works
              </a>
            </div>

            {error && <p className="mt-5 text-sm text-muted">{error}</p>}
            {restaurants.length > 0 && (
              <dl className="mt-10 flex gap-8">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Restaurants</dt>
                  <dd className="font-display text-2xl font-bold">{restaurants.length}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Tables to pick from</dt>
                  <dd className="font-display text-2xl font-bold">{tableCount}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Confirmation</dt>
                  <dd className="font-display text-2xl font-bold">Instant</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 py-20">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">How it works</p>
        <h2 className="mt-2 font-display text-3xl font-bold">From hungry to booked in three steps</h2>

        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl bg-panel p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/15 font-display text-lg font-bold text-brand">
                {index + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {restaurants.length > 0 && (
        <section className="pb-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand">Featured</p>
              <h2 className="mt-2 font-display text-3xl font-bold">Where do you want to eat?</h2>
            </div>
            <Link to="/restaurants" className="text-sm text-brand hover:underline">See all →</Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.slice(0, 3).map((restaurant) => (
              <Link
                key={restaurant.id}
                to={`/restaurants/${restaurant.id}`}
                className="group overflow-hidden rounded-2xl bg-panel transition hover:-translate-y-1 hover:ring-1 hover:ring-brand"
              >
                {restaurant.imageUrl ? (
                  <img src={restaurant.imageUrl} alt={restaurant.name} className="h-40 w-full object-cover" />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-linear-to-br from-brand/30 to-surface font-display text-5xl font-bold text-brand">
                    {restaurant.name.charAt(0)}
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold group-hover:text-brand">{restaurant.name}</h3>
                    {restaurant.modelUrl && (
                      <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">
                        3D
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted">{restaurant.cuisine} · {restaurant.city}</p>
                  <p className="mt-3 line-clamp-2 text-sm text-muted">{restaurant.description}</p>
                  <p className="mt-3 text-xs text-muted">
                    {formatTime(restaurant.opensAt)} – {formatTime(restaurant.closesAt)} · {restaurant.tableCount} tables
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="pb-20">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">Why TableView 3D</p>
        <h2 className="mt-2 font-display text-3xl font-bold">Booking that feels like walking in</h2>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-white/10 p-6">
              <div className="h-1 w-10 rounded-full bg-brand" />
              <h3 className="mt-4 font-display text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-4 overflow-hidden rounded-3xl bg-linear-to-br from-brand/25 via-panel to-panel p-10 text-center">
        <h2 className="font-display text-3xl font-bold">Ready for dinner?</h2>
        <p className="mx-auto mt-3 max-w-md text-muted">Pick a restaurant, choose your table, and you're set.</p>
        <Link to="/restaurants" className={`${primaryButton} mt-6 inline-block px-6 py-3`}>
          Browse restaurants
        </Link>
      </section>
    </div>
  )
}
