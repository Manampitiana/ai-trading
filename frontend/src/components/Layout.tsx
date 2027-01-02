import { useEffect, useState } from 'react'
import {
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { api, getToken } from '../api'

const LOCK = 'M6 10h12a2 2 0 012 2v7a2 2 0 01-2 2H6a2 2 0 01-2-2v-7a2 2 0 012-2zM8 10V7a4 4 0 018 0v3'

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

const links = [
  {
    to: '/',
    label: 'Tableau de bord',
    short: 'Accueil',
    icon: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
  },
  {
    to: '/analyse',
    label: 'Analyser',
    short: 'Analyser',
    icon: 'M4 20V10m8 10V4m8 16v-7',
  },
  {
    to: '/historique',
    label: 'Historique',
    short: 'Historique',
    icon: 'M12 7v5l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    to: '/journal',
    label: 'Journal',
    short: 'Journal',
    icon: 'M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h3',
  },
  {
    to: '/risque',
    label: 'Calcul du risque',
    short: 'Risque',
    icon: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',
  },
]

export default function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  if (!getToken()) {
    return <Navigate to="/connexion" replace />
  }


  async function logout() {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // Esorina ihany koa ny session locale raha tsy mandeha ny API.
    } finally {
      localStorage.removeItem('token')
      navigate('/connexion', { replace: true })
    }
  }

  return (
    <div className="min-h-dvh bg-paper md:pl-64">

      {/* Sidebar / Header */}
      <header className="
        sticky top-0 z-30
        flex items-center justify-between
        border-b border-white/10 bg-ink
        px-4 py-3 text-white
        md:fixed md:inset-y-0 md:left-0
        md:w-64 md:flex-col md:items-stretch
        md:border-b-0 md:border-r md:px-4 md:py-6
      ">

        {/* Logo */}
        <div className="flex items-center gap-3 md:px-3">
          <div className="
            flex size-10 shrink-0 items-center justify-center
            rounded-xl bg-bull/15 text-bull
          ">
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 17l6-6 4 4 8-9" />
              <path d="M15 6h6v6" />
            </svg>
          </div>

          <div>
            <p className="text-base font-bold tracking-tight">
              AI Trading
              <span className="text-bull"> Analyzer</span>
            </p>
            <p className="hidden text-[11px] text-white/50 md:block">
              Smart market analysis
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Navigation principale"
          className="
            fixed inset-x-0 bottom-0 z-40
            grid grid-cols-5 gap-1
            border-t border-white/10
            bg-ink px-2 pt-2
            pb-[calc(0.5rem+env(safe-area-inset-bottom))]
            md:static md:mt-10 md:flex md:flex-col
            md:gap-2 md:border-0 md:bg-transparent
            md:p-0
          "
        >
          <p className="
            hidden px-3 pb-2 text-[10px]
            font-semibold uppercase tracking-[0.18em]
            text-white/40 md:block
          ">
            Menu principal
          </p>

          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              aria-label={link.label}
              className={({ isActive }) =>
                `
                  group relative flex flex-col items-center
                  justify-center gap-1 rounded-lg
                  px-1 py-2 text-[10px] font-medium
                  transition-all duration-200
                  md:flex-row md:justify-start
                  md:gap-3 md:px-3 md:py-3 md:text-sm
                  ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                  }
                `
              }
            >
              {({ isActive }) => (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    className={`size-5 shrink-0 ${
                      isActive ? 'text-bull' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={link.icon} />
                  </svg>

                  <span className="md:hidden">
                    {link.short}
                  </span>

                  <span className="hidden md:inline">
                    {link.label}
                  </span>

                  {isActive && (
                    <span className="
                      absolute right-3 hidden
                      h-2 w-2 rounded-full bg-bull
                      md:block
                    " />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar bottom */}
        <div className="
          hidden border-t border-white/10 pt-5
          md:mt-auto md:block
        ">
          <div className="mb-4 rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-bull" />
              <span className="text-xs font-medium text-white/80">
                Espace d'analyse
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/40">
              Analyse technique et suivi de vos opportunités.
            </p>
          </div>

          <NavLink to="/compte" className="mb-1 flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-white/65 hover:bg-white/10 hover:text-white">
            <Icon d={LOCK} className="size-5" />
            Mot de passe
          </NavLink>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="
              flex w-full items-center gap-3 rounded-lg
              px-3 py-3 text-sm text-white/65
              transition hover:bg-bear/10 hover:text-white
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-bull
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 012 2v14a2 2 0 01-2 2h-6" />
            </svg>
            {loggingOut ? 'Déconnexion...' : 'Déconnexion'}
          </button>
        </div>

        <NavLink to="/compte" className="ml-auto rounded-lg px-2 py-2 text-xs text-white/70 hover:text-white md:hidden">Compte</NavLink>

        {/* Mobile logout */}
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="
            rounded-lg px-2 py-2 text-xs
            text-white/70 transition hover:text-white
            disabled:opacity-50
            md:hidden
          "
        >
          {loggingOut ? 'Sortie...' : 'Quitter'}
        </button>
      </header>

      {/* Main content */}
      <main className="
        mx-auto min-h-dvh w-full max-w-7xl
        px-4 py-6 pb-32
        sm:px-6
        md:px-8 md:py-8 md:pb-10
        lg:px-10
      ">

        <Outlet />

        {/* Disclaimer */}
        <footer className="
          mt-12 border-t border-ink/10
          pt-5 text-center text-xs leading-relaxed
          text-ink/50 md:text-left
        ">
          <p>
            Aide à la décision uniquement. Aucun résultat n’est garanti
            et aucun ordre n’est passé automatiquement.
          </p>
          <p className="mt-2">
            © {new Date().getFullYear()} AI Trading Analyzer
          </p>
        </footer>
      </main>
    </div>
  )
}