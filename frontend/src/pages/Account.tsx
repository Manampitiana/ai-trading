import { useState, type FormEvent } from 'react'
import { api } from '../api'

const field =
  'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-sm text-ink outline-none transition focus:border-bull focus:bg-white focus:ring-4 focus:ring-bull/10 disabled:opacity-60'

function Icon({ d, className }: { d: string; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const LOCK = 'M6 10h12a2 2 0 012 2v7a2 2 0 01-2 2H6a2 2 0 01-2-2v-7a2 2 0 012-2zM8 10V7a4 4 0 018 0v3'
const EYE = 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 11-6 0 3 3 0 016 0z'
const EYE_OFF = 'M3 3l18 18M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4 10 7-.4 1.2-1.3 2.4-2.5 3.4M6.2 6.2C4 7.5 2.5 9.5 2 12c1 3 5 7 10 7 1.1 0 2.2-.2 3.2-.6'

const inputs = [
  ['current_password', 'Mot de passe actuel', 'current-password'],
  ['password', 'Nouveau mot de passe (12 caractères minimum)', 'new-password'],
  ['password_confirmation', 'Confirmer le nouveau mot de passe', 'new-password'],
]

export default function Account() {
  const [message, setMessage] = useState({ text: '', ok: false })
  const [saving, setSaving] = useState(false)
  const [visible, setVisible] = useState<Record<string, boolean>>({})

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setSaving(true)
    setMessage({ text: '', ok: false })
    try {
      const body = JSON.stringify(Object.fromEntries(new FormData(form)))
      await api('/auth/password', { method: 'PUT', body })
      form.reset()
      setMessage({ text: 'Mot de passe modifié. Les autres sessions sont fermées.', ok: true })
    } catch (err) {
      setMessage({ text: (err as Error).message, ok: false })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-12">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">Trading workspace</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">Mon compte</h1>
        <p className="mt-2 text-sm text-ink/60">Modifiez votre mot de passe.</p>
      </div>
      <form onSubmit={submit} className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {inputs.map(([name, label, auto]) => (
          <div key={name}>
            <label htmlFor={name} className="text-sm font-semibold text-ink">{label}</label>
            <div className="relative mt-2">
              <Icon d={LOCK} className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              <input id={name} name={name} type={visible[name] ? 'text' : 'password'} autoComplete={auto} required disabled={saving} className={field} />
              <button
                type="button"
                onClick={() => setVisible({ ...visible, [name]: !visible[name] })}
                aria-label={`${visible[name] ? 'Masquer' : 'Afficher'} : ${label}`}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-ink"
              >
                <Icon d={visible[name] ? EYE_OFF : EYE} className="size-5" />
              </button>
            </div>
          </div>
        ))}
        {message.text && <p role="status" className={`text-sm ${message.ok ? 'text-bull' : 'text-bear'}`}>{message.text}</p>}
        <button disabled={saving} className="rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {saving ? 'Enregistrement...' : 'Changer le mot de passe'}
        </button>
      </form>
    </div>
  )
}