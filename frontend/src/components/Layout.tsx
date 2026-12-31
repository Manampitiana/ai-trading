import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api, getToken } from '../api'

const links = [
  { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z' },
  { to: '/analyse', label: 'Analyser', short: 'Analyser', icon: 'M4 20V10m8 10V4m8 16v-7' },
  { to: '/historique', label: 'Historique', short: 'Historique', icon: 'M12 7v5l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z' },
  { to: '/journal', label: 'Journal', short: 'Journal', icon: 'M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h3' },
]

export default function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (!getToken()) return <Navigate to="/connexion" replace />

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } finally {
      localStorage.removeItem('token')
      navigate('/connexion', { replace: true })
    }
  }

  return (
    <div className="min-h-dvh md:pl-60">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-ink px-4 py-3 text-white md:fixed md:inset-y-0 md:left-0 md:w-60 md:flex-col md:items-stretch md:justify-start md:overflow-y-auto md:px-4 md:py-6">
        <p className="text-lg font-semibold md:px-3">AI Trading Analyzer</p>
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 bg-ink pb-[env(safe-area-inset-bottom)] md:static md:mt-8 md:flex md:flex-col md:gap-1 md:pb-0"
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2 text-xs md:flex-row md:gap-3 md:rounded-lg md:px-3 md:py-3 md:text-sm ${isActive ? 'bg-white/15 font-medium text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`
              }
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={l.icon} />
              </svg>
              <span className="md:hidden">{l.short}</span>
              <span className="hidden md:inline">{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={logout} className="py-2 text-sm text-white/80 underline-offset-4 hover:underline md:mt-auto md:px-3 md:text-left">
          Déconnexion
        </button>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 pb-28 md:px-8 md:py-10">
        <Outlet />
        <p className="mt-10 text-xs text-ink/60">
          Aide à la décision uniquement. Aucun résultat n’est garanti et aucun ordre n’est passé.
        </p>
      </main>
    </div>
  )
}