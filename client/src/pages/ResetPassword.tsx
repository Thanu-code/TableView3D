import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { inputClass, primaryButton } from '../ui'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const response = await api<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token, newPassword: password }),
      })
      setMessage(response.message)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  if (!email || !token) {
    return (
      <p className="text-muted">
        This reset link is not valid.{' '}
        <Link to="/forgot-password" className="text-brand hover:underline">Request a new one</Link>.
      </p>
    )
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-panel p-8 shadow-xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Choose a new password</h1>

      {message ? (
        <div className="space-y-4">
          <p className="rounded-lg bg-available/10 p-3 text-sm text-available">{message}</p>
          <Link to="/login" className={`${primaryButton} inline-block`}>Go to login</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}

          <div>
            <label className="mb-1 block text-sm text-muted">New password</label>
            <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Confirm new password</label>
            <input type="password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} className={inputClass} />
          </div>

          <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
            {busy ? 'Saving...' : 'Update password'}
          </button>
        </form>
      )}
    </div>
  )
}
