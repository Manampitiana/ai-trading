import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'

type News = { id: number; title: string; currency: string; event_time: string }

const field = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-ink'

export default function NewsFilter() {
  const [events, setEvents] = useState<News[]>([])
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())

  const load = useCallback(async () => {
    try {
      setEvents(await api('/economic-events'))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [load])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    try {
      // l’heure saisie est l’heure locale ; elle est envoyée en UTC
      await api('/economic-events', { method: 'POST', body: JSON.stringify({ ...data, event_time: new Date(data.event_time).toISOString() }) })
      form.reset()
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function remove(id: number) {
    try {
      await api(`/economic-events/${id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const minutes = (e: News) => Math.round((new Date(e.event_time).getTime() - now) / 60000)
  const near = events.filter((e) => minutes(e) <= 60 && minutes(e) >= -30)

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-bold text-ink">Annonces économiques</h2>

      {near.map((e) => (
        <p key={e.id} role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          {e.currency} · {e.title} {minutes(e) >= 0 ? `dans ${minutes(e)} min` : `il y a ${-minutes(e)} min`} : évitez d’entrer maintenant.
        </p>
      ))}

      <p className="text-xs text-ink/60">
        Saisies par vous depuis un calendrier économique. L’application n’en récupère aucune : une liste vide ne signifie pas qu’il n’y a pas d’annonce.
      </p>

      <ul className="divide-y divide-slate-100 text-sm">
        {events.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 py-2">
            <span><b>{e.currency}</b> {e.title}<span className="block text-xs text-ink/50">{new Date(e.event_time).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span></span>
            <button type="button" onClick={() => remove(e.id)} className="text-xs font-semibold text-bear">Supprimer</button>
          </li>
        ))}
      </ul>

      <details>
        <summary className="cursor-pointer text-sm font-semibold text-ink">Ajouter une annonce</summary>
        <form onSubmit={add} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input name="title" required maxLength={100} placeholder="Ex : NFP" aria-label="Nom de l’annonce" className={field} />
          <input name="currency" required minLength={3} maxLength={3} defaultValue="USD" aria-label="Devise" className={field} />
          <input name="event_time" type="datetime-local" required aria-label="Date et heure locales" className={field} />
          <button className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white">Ajouter</button>
        </form>
      </details>

      {error && <p role="alert" className="text-sm text-bear">{error}</p>}
    </section>
  )
}