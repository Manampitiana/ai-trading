import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, getToken } from '../api'

const field = 'mt-1 w-full rounded-md border border-slate-300 px-3 py-3 text-base'

export default function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (getToken()) return <Navigate to="/" replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))
      const data = await api('/auth/login', { method: 'POST', body })
      localStorage.setItem('token', data.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6">
        <h1 className="text-2xl font-semibold">AI Trading Analyzer</h1>
        <label className="block">Adresse e-mail
          <input name="email" type="email" autoComplete="username" required className={field} />
        </label>
        <label className="block">Mot de passe
          <input name="password" type="password" autoComplete="current-password" required className={field} />
        </label>
        {error && <p role="alert" className="text-bear">{error}</p>}
        <button disabled={busy} className="w-full rounded-md bg-ink px-5 py-3 font-medium text-white disabled:opacity-50">
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}