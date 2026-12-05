import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { inputClass, primaryButton } from '../ui'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const response = await api<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setMessage(response.message)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-panel p-8 shadow-xl">
      <h1 className="mb-2 font-display text-2xl font-bold">Forgot password</h1>
      <p className="mb-6 text-sm text-muted">Enter your email and we'll send you a reset link.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}
        {message && <p className="rounded-lg bg-available/10 p-3 text-sm text-available">{message}</p>}

        <div>
          <label className="mb-1 block text-sm text-muted">Email</label>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
        </div>

        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Sending...' : 'Send reset link'}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        <Link to="/login" className="text-brand hover:underline">Back to login</Link>
      </p>
    </div>
  )
}
