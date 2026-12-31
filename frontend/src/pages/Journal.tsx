import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'

type Trade = {
  id: number; symbol: string; mode: string; direction: string; entry: number
  stop_loss: number; exit_price: number | null; notes: string | null; r: number | null; created_at: string
}

const field = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base'
const button = 'rounded-md bg-ink px-4 py-2 font-medium text-white'

export default function Journal() {
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState('')

  const load = () => api('/journal-trades').then(setTrades).catch((e: Error) => setError(e.message))
  useEffect(() => { load() }, [])

  async function send(e: FormEvent<HTMLFormElement>, path: string, method: string) {
    e.preventDefault()
    const form = e.currentTarget
    setError('')
    try {
      await api(path, { method, body: JSON.stringify(Object.fromEntries(new FormData(form))) })
      form.reset()
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Supprimer ce trade du journal ?')) return
    try {
      await api(`/journal-trades/${id}`, { method: 'DELETE' })
      await load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const closed = trades.filter((t) => t.r !== null)
  const total = (mode: string) => closed.filter((t) => t.mode === mode).reduce((sum, t) => sum + t.r!, 0)

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Journal de trading</h1>
      <p className="mt-2 text-ink/70">
        {closed.length} trades clôturés. Paper : {total('paper').toFixed(2)}R. Réel : {total('reel').toFixed(2)}R (hors frais).
      </p>
      <form onSubmit={(e) => send(e, '/journal-trades', 'POST')} className="mt-6 grid gap-3 rounded-lg bg-white p-4 sm:grid-cols-3">
        <label>Symbole<input name="symbol" required defaultValue="XAUUSD" className={field} /></label>
        <label>Type<select name="mode" className={field}><option value="paper">Paper</option><option value="reel">Réel</option></select></label>
        <label>Sens<select name="direction" className={field}><option>BUY</option><option>SELL</option></select></label>
        <label>Entry<input name="entry" type="number" step="any" required className={field} /></label>
        <label>Stop Loss<input name="stop_loss" type="number" step="any" required className={field} /></label>
        <label className="sm:col-span-3">Pourquoi ce trade ? Dans quel état d’esprit ?<textarea name="notes" rows={2} className={field} /></label>
        <button className={button}>Ajouter le trade</button>
      </form>
      {error && <p role="alert" className="mt-3 text-bear">{error}</p>}
      <ul className="mt-6 space-y-3">
        {trades.map((t) => (
          <li key={t.id} className="rounded-lg bg-white p-4">
            <p className="font-medium">
              {t.symbol} {t.direction} ({t.mode}) à {t.entry}, SL {t.stop_loss}
              {t.r !== null && <span className={t.r > 0 ? 'text-bull' : 'text-bear'}> : sortie {t.exit_price}, {t.r}R</span>}
            </p>
            {t.notes && <p className="mt-1 text-sm text-ink/70">{t.notes}</p>}
            <button type="button" onClick={() => remove(t.id)} className="mt-2 py-2 text-sm text-bear underline">Supprimer</button>
            {t.r === null && (
              <form onSubmit={(e) => send(e, `/journal-trades/${t.id}`, 'PATCH')} className="mt-2 flex flex-wrap gap-2">
                <input name="exit_price" type="number" step="any" required aria-label="Prix de sortie" placeholder="Prix de sortie" className="rounded-md border border-slate-300 px-3 py-2" />
                <button className={button}>Clôturer</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}