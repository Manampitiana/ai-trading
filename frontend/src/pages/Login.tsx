
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, getToken } from '../api'

export default function Login() {
  const navigate = useNavigate()

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  if (getToken()) {
    return <Navigate to="/" replace />
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (busy) return

    setBusy(true)
    setError('')

    try {
      const body = JSON.stringify(
        Object.fromEntries(new FormData(e.currentTarget))
      )

      const data = await api('/auth/login', {
        method: 'POST',
        body,
      })

      if (!data.token) {
        throw new Error('Token de connexion introuvable.')
      }

      localStorage.setItem('token', data.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        (err as Error).message || 'Une erreur est survenue.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="
      relative flex min-h-dvh items-center justify-center
      overflow-hidden bg-ink px-4 py-10
    ">

      {/* Background decoration */}
      <div className="
        pointer-events-none absolute -left-32 -top-32
        size-96 rounded-full bg-bull/10 blur-3xl
      " />

      <div className="
        pointer-events-none absolute -bottom-40 -right-32
        size-96 rounded-full bg-blue-500/10 blur-3xl
      " />

      {/* Login container */}
      <div className="relative z-10 w-full max-w-md">

        {/* Brand */}
        <div className="mb-8 text-center">

          <div className="
            mx-auto mb-5 flex size-16 items-center
            justify-center rounded-2xl border
            border-bull/20 bg-bull/10 text-bull
            shadow-lg shadow-bull/5
          ">
            <svg
              viewBox="0 0 24 24"
              className="size-9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 17l6-6 4 4 8-9" />
              <path d="M15 6h6v6" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white">
            AI Trading <span className="text-bull">Analyzer</span>
          </h1>

          <p className="mt-2 text-sm text-white/50">
            Votre espace d'analyse technique intelligent
          </p>
        </div>

        {/* Form card */}
        <form
          onSubmit={submit}
          className="
            space-y-5 rounded-2xl border
            border-white/10 bg-white p-6
            shadow-2xl shadow-black/20
            sm:p-8
          "
        >

          <div className="mb-2">
            <h2 className="text-xl font-bold text-ink">
              Bienvenue !
            </h2>

            <p className="mt-1 text-sm text-ink/55">
              Connectez-vous à votre compte pour continuer.
            </p>
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="text-sm font-semibold text-ink"
            >
              Adresse e-mail
            </label>

            <div className="relative mt-2">
              <svg
                viewBox="0 0 24 24"
                className="
                  absolute left-3 top-1/2 size-5
                  -translate-y-1/2 text-slate-400
                "
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="exemple@email.com"
                required
                disabled={busy}
                className="
                  w-full rounded-xl border border-slate-200
                  bg-slate-50 py-3 pl-11 pr-4 text-sm
                  text-ink outline-none transition
                  placeholder:text-slate-400
                  focus:border-bull focus:bg-white
                  focus:ring-4 focus:ring-bull/10
                  disabled:opacity-60
                "
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="text-sm font-semibold text-ink"
              >
                Mot de passe
              </label>
            </div>

            <div className="relative mt-2">
              <svg
                viewBox="0 0 24 24"
                className="
                  absolute left-3 top-1/2 size-5
                  -translate-y-1/2 text-slate-400
                "
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 018 0v3" />
              </svg>

              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                required
                disabled={busy}
                className="
                  w-full rounded-xl border border-slate-200
                  bg-slate-50 py-3 pl-11 pr-12 text-sm
                  text-ink outline-none transition
                  placeholder:text-slate-400
                  focus:border-bull focus:bg-white
                  focus:ring-4 focus:ring-bull/10
                  disabled:opacity-60
                "
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={busy}
                aria-label={
                  showPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                }
                className="
                  absolute right-3 top-1/2
                  -translate-y-1/2 text-slate-400
                  transition hover:text-ink
                "
              >
                {showPassword ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                    <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4 10 7-0.4 1.2-1.3 2.4-2.5 3.4M6.2 6.2C4 7.5 2.5 9.5 2 12c1 3 5 7 10 7 1.1 0 2.2-.2 3.2-.6" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="
                flex items-start gap-3 rounded-xl
                border border-red-200 bg-red-50 p-3
                text-sm text-red-700
              "
            >
              <svg
                viewBox="0 0 24 24"
                className="mt-0.5 size-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5m0 3h.01" />
              </svg>

              <p>{error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={busy}
            className="
              flex w-full items-center justify-center
              gap-2 rounded-xl bg-ink px-5 py-3.5
              text-sm font-semibold text-white
              shadow-lg shadow-ink/15 transition
              hover:bg-slate-800
              focus-visible:outline-none
              focus-visible:ring-4 focus-visible:ring-bull/20
              disabled:cursor-not-allowed disabled:opacity-60
            "
          >
            {busy ? (
              <>
                <svg
                  className="size-5 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="3"
                    opacity=".25"
                  />
                  <path
                    d="M21 12a9 9 0 00-9-9"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
                Connexion en cours...
              </>
            ) : (
              <>
                Se connecter
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>

          <p className="text-center text-xs leading-relaxed text-ink/45">
            En vous connectant, vous accédez à votre espace
            personnel d'analyse technique.
          </p>
        </form>

        {/* Footer */}
        <p className="
          mt-7 text-center text-xs
          leading-relaxed text-white/40
        ">
          AI Trading Analyzer
          <span className="mx-2">·</span>
          Aide à la décision uniquement
        </p>
      </div>
    </main>
  )
}
