import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import { inputClass, primaryButton } from '../ui'
import type { AdminTable } from '../types'

type FormState = { number: string; seats: string; location: string; isActive: boolean }
const emptyForm: FormState = { number: '', seats: '2', location: 'Indoor', isActive: true }
const byNumber = (a: AdminTable, b: AdminTable) => a.number - b.number

export default function AdminTables({ restaurantId }: { restaurantId: number }) {
  const [tables, setTables] = useState<AdminTable[]>([])
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    setTables([])
    setEditingId(null)
    setForm(emptyForm)
    api<AdminTable[]>(`/api/admin/tables?restaurantId=${restaurantId}`)
      .then(setTables)
      .catch((error) => setError(error instanceof Error ? error.message : 'Something went wrong'))
      .finally(() => setLoading(false))
  }, [restaurantId])

  function startEdit(table: AdminTable) {
    setEditingId(table.id)
    setForm({ number: String(table.number), seats: String(table.seats), location: table.location, isActive: table.isActive })
    setError('')
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const body = JSON.stringify({
      number: Number(form.number),
      seats: Number(form.seats),
      location: form.location,
      isActive: form.isActive,
    })

    try {
      if (editingId === null) {
        const created = await api<AdminTable>(`/api/admin/tables?restaurantId=${restaurantId}`, { method: 'POST', body })
        setTables((list) => [...list, created].sort(byNumber))
      } else {
        const updated = await api<AdminTable>(`/api/admin/tables/${editingId}`, { method: 'PUT', body })
        setTables((list) => list.map((table) => table.id === updated.id ? updated : table).sort(byNumber))
      }
      resetForm()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(table: AdminTable) {
    setError('')
    try {
      const updated = await api<AdminTable>(`/api/admin/tables/${table.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          number: table.number,
          seats: table.seats,
          location: table.location,
          isActive: !table.isActive,
        }),
      })
      setTables((list) => list.map((item) => item.id === updated.id ? updated : item))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-5">
      <div className="md:col-span-3">
        {error && <p className="mb-4 rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
        {loading && <p className="text-muted">Loading...</p>}
        <ul className="space-y-2">
          {tables.map((table) => (
            <li key={table.id} className="flex items-center justify-between rounded-xl bg-panel p-4">
              <div className="flex items-center gap-3">
                <i className={`h-3 w-3 rounded-full ${table.isActive ? 'bg-available' : 'bg-muted'}`} />
                <div>
                  <div className={`font-display text-lg font-semibold ${table.isActive ? '' : 'text-muted line-through'}`}>Table {table.number}</div>
                  <div className="text-sm text-muted">{table.seats} seats · {table.location} · {table.isActive ? 'Active' : 'Disabled'}</div>
                </div>
              </div>
              <div className="flex gap-4 text-sm">
                <button onClick={() => startEdit(table)} className="text-brand hover:underline">Edit</button>
                <button onClick={() => toggleActive(table)} className="text-muted hover:text-ink hover:underline">{table.isActive ? 'Disable' : 'Enable'}</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={handleSubmit} className="h-fit space-y-4 rounded-2xl bg-panel p-6 md:col-span-2">
        <h2 className="font-display text-lg font-semibold">{editingId === null ? 'Add a table' : 'Edit table'}</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm text-muted">Number</label>
            <input type="number" required min={1} max={999} value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Seats</label>
            <input type="number" required min={1} max={20} value={form.seats} onChange={(event) => setForm({ ...form, seats: event.target.value })} className={inputClass} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Location</label>
          <select value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className={inputClass}>
            <option>Window</option>
            <option>Indoor</option>
            <option>Patio</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
          Active (visible to customers)
        </label>
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className={primaryButton}>{busy ? 'Saving...' : editingId === null ? 'Add table' : 'Save changes'}</button>
          {editingId !== null && <button type="button" onClick={resetForm} className="text-sm text-muted hover:text-ink">Cancel</button>}
        </div>
      </form>
    </div>
  )
}
