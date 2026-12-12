import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../features/auth/useAuth'
import { Logo } from './Logo'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap text-sm font-medium transition-colors ${
    isActive ? 'text-paper' : 'text-muted hover:text-paper'
  }`

export function Layout() {
  const { session, profile, isAdmin, loading } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Logo />
          <nav className="flex flex-1 gap-5 overflow-x-auto" aria-label="Principal">
            <NavLink to="/" end className={navClass}>Catálogo</NavLink>
            <NavLink to="/biblioteca" className={navClass}>Mi biblioteca</NavLink>
            {isAdmin && <NavLink to="/admin" className={navClass}>Administrar</NavLink>}
          </nav>

          {!loading &&
            (session ? (
              <div className="flex items-center gap-4">
                {profile && (
                  <Link to={`/u/${profile.username}`} className="text-sm font-medium hover:text-celadon">
                    @{profile.username}
                  </Link>
                )}
                <button onClick={handleSignOut} className="text-sm text-muted hover:text-paper">
                  Salir
                </button>
              </div>
            ) : (
              <Link
                to="/ingresar"
                className="rounded-md bg-celadon px-3 py-1.5 text-sm font-semibold text-ink hover:bg-celadon-deep"
              >
                Ingresar
              </Link>
            ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        Girok · Tu mundo de historias. Tu biblioteca. Tu progreso.
      </footer>
    </div>
  )
}
