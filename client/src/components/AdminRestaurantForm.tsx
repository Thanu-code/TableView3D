import { useState, type ChangeEvent, type FormEvent } from 'react'
import { api } from '../api'
import { inputClass, primaryButton } from '../ui'
import type { Restaurant } from '../types'

type FormState = {
  name: string
  cuisine: string
  city: string
  address: string
  description: string
  imageUrl: string
  opensAt: string
  closesAt: string
  isActive: boolean
  modelUrl: string
  ownerEmail: string
}

type TextField = Exclude<keyof FormState, 'isActive'>

const blank: FormState = {
  name: '',
  cuisine: '',
  city: '',
  address: '',
  description: '',
  imageUrl: '',
  opensAt: '17:00',
  closesAt: '22:00',
  isActive: true,
  modelUrl: '',
  ownerEmail: '',
}

function fromRestaurant(restaurant: Restaurant): FormState {
  return {
    name: restaurant.name,
    cuisine: restaurant.cuisine,
    city: restaurant.city,
    address: restaurant.address,
    description: restaurant.description,
    imageUrl: restaurant.imageUrl ?? '',
    opensAt: restaurant.opensAt.slice(0, 5),
    closesAt: restaurant.closesAt.slice(0, 5),
    isActive: restaurant.isActive,
    modelUrl: restaurant.modelUrl ?? '',
    ownerEmail: '',
  }
}

type Props = {
  restaurant: Restaurant | null
  isPlatformAdmin: boolean
  onSaved: (restaurant: Restaurant) => void
  onCancel?: () => void
}

export default function AdminRestaurantForm({
  restaurant,
  isPlatformAdmin,
  onSaved,
  onCancel,
}: Props) {
  const [form, setForm] = useState<FormState>(() =>
    restaurant ? fromRestaurant(restaurant) : blank,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const set = (key: TextField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((current) => ({ ...current, [key]: event.target.value }))
      setDone(false)
    }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setDone(false)
    setBusy(true)

    const body = JSON.stringify({
      name: form.name,
      cuisine: form.cuisine,
      city: form.city,
      address: form.address,
      description: form.description,
      imageUrl: form.imageUrl.trim() || null,
      opensAt: `${form.opensAt}:00`,
      closesAt: `${form.closesAt}:00`,
      isActive: form.isActive,
      modelUrl: form.modelUrl.trim() || null,
      ownerEmail: form.ownerEmail.trim() || null,
    })

    try {
      const saved = restaurant
        ? await api<Restaurant>(`/api/admin/restaurants/${restaurant.id}`, { method: 'PUT', body })
        : await api<Restaurant>('/api/admin/restaurants', { method: 'POST', body })
      onSaved(saved)
      setDone(true)
      setForm((current) => ({ ...current, ownerEmail: '' }))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-4 rounded-2xl bg-panel p-6">
      <h2 className="font-display text-lg font-semibold">
        {restaurant ? 'Restaurant details' : 'New restaurant'}
      </h2>

      {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
      {done && <p className="rounded-lg bg-available/10 p-3 text-sm text-available">Saved.</p>}

      <div>
        <label className="mb-1 block text-sm text-muted">Name</label>
        <input required maxLength={100} value={form.name} onChange={set('name')} className={inputClass} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-muted">Cuisine</label>
          <input maxLength={50} value={form.cuisine} onChange={set('cuisine')} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">City</label>
          <input maxLength={80} value={form.city} onChange={set('city')} className={inputClass} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm text-muted">Address</label>
        <input maxLength={200} value={form.address} onChange={set('address')} className={inputClass} />
      </div>

      <div>
        <label className="mb-1 block text-sm text-muted">Description</label>
        <textarea
          rows={3}
          maxLength={1000}
          value={form.description}
          onChange={set('description')}
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-muted">Photo URL (optional)</label>
        <input
          value={form.imageUrl}
          onChange={set('imageUrl')}
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-muted">Opens</label>
          <input
            type="time"
            required
            value={form.opensAt}
            onChange={set('opensAt')}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Last seating before</label>
          <input
            type="time"
            required
            value={form.closesAt}
            onChange={set('closesAt')}
            className={inputClass}
          />
        </div>
      </div>

      {isPlatformAdmin && (
        <>
          <div>
            <label className="mb-1 block text-sm text-muted">3D model file (optional)</label>
            <input
              value={form.modelUrl}
              onChange={set('modelUrl')}
              placeholder="/models/restaurant.glb"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">
              Owner email (leave blank to keep the current owner)
            </label>
            <input
              type="email"
              value={form.ownerEmail}
              onChange={set('ownerEmail')}
              placeholder="owner@example.com"
              className={inputClass}
            />
          </div>
        </>
      )}

      <label className="flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(event) => {
            setForm((current) => ({ ...current, isActive: event.target.checked }))
            setDone(false)
          }}
        />
        Visible to customers
      </label>

      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? 'Saving...' : restaurant ? 'Save changes' : 'Create restaurant'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-muted hover:text-ink">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
