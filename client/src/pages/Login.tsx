import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { inputClass, primaryButton } from '../ui'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname: string; search: string } } | null)?.from

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password, rememberMe)
      navigate(from ? from.pathname + from.search : '/restaurants', { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-panel p-8 shadow-xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Login</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-booked/10 p-3 text-sm text-booked">{error}</p>}

        <div>
          <label className="mb-1 block text-sm text-muted">Email</label>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Password</label>
          <input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
          Remember me
        </label>
        <p className="text-right text-sm">
          <Link to="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
        </p>

        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? 'Signing in...' : 'Login'}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        No account yet? <Link to="/register" className="text-brand hover:underline">Register</Link>
      </p>
    </div>
  )
}
