import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

const CURRENT_YEAR = new Date().getFullYear()

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition hover:text-brand ${isActive ? 'text-brand' : 'text-muted'}`

  return (
    <div className="min-h-screen overflow-x-clip bg-surface font-sans text-ink">
      <header className="border-b border-white/10 bg-panel/75 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="font-display text-xl font-bold">
            TableView{' '}
            <span className="rounded bg-brand px-1.5 py-0.5 text-xs text-surface">3D</span>
          </Link>

          <nav className="flex items-center gap-5">
            <NavLink to="/restaurants" className={linkClass}>Restaurants</NavLink>
            {user && <NavLink to="/my-reservations" className={linkClass}>My reservations</NavLink>}
            {user?.roles.some((role) => role === 'Admin' || role === 'Owner') && (
              <NavLink to="/admin" className={linkClass}>Admin</NavLink>
            )}

            {user ? (
              <>
                <span className="hidden text-sm text-muted sm:inline">{user.email}</span>
                <button onClick={handleLogout} className="text-sm text-muted hover:text-brand">
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Login</NavLink>
                <Link to="/register" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-surface hover:bg-brand-light">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-white/10 py-8 text-center text-sm text-muted">
        © {CURRENT_YEAR} TableView 3D · Built with ASP.NET Core, React and Blender
      </footer>
    </div>
  )
}
