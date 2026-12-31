import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { api, getToken } from '../api'

const links = [
  { to: '/', label: 'Tableau de bord' },
  { to: '/analyse', label: 'Analyser' },
  { to: '/historique', label: 'Historique' },
  { to: '/journal', label: 'Journal' },
]

export default function Layout() {
  const navigate = useNavigate()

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
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="flex items-center justify-between bg-ink px-5 py-4 text-white md:flex-col md:items-stretch md:justify-start md:py-8">
        <p className="font-semibold text-lg">AI Trading Analyzer</p>
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 bg-ink pb-[env(safe-area-inset-bottom)] md:static md:mt-8 md:flex md:flex-col md:gap-1"
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end
              className={({ isActive }) =>
                `px-2 py-4 text-center text-sm md:rounded-md md:px-3 md:py-2 md:text-left ${isActive ? 'bg-white/15 font-medium' : 'text-white/75 hover:bg-white/10'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={logout} className="py-2 text-sm underline md:mt-8 md:text-left">
          Déconnexion
        </button>
      </aside>
      <main className="w-full max-w-5xl px-4 py-6 pb-28 md:px-10 md:py-10">
        <Outlet />
        <p className="mt-10 text-sm text-ink/70">
          Aide à la décision uniquement. Aucun résultat n’est garanti et aucun ordre n’est passé.
        </p>
      </main>
    </div>
  )
}