import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { inputClass, primaryButton } from '../ui'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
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
      await register(email, password)
      navigate('/restaurants', { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-panel p-8 shadow-xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Create account</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}

        <div>
          <label className="mb-1 block text-sm text-muted">Email</label>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Password</label>
          <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
          <p className="mt-1 text-xs text-muted">At least 8 characters, with upper and lower case letters and a number.</p>
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Confirm password</label>
          <input type="password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} className={inputClass} />
        </div>

        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        Already have an account? <Link to="/login" className="text-brand hover:underline">Login</Link>
      </p>
    </div>
  )
}
