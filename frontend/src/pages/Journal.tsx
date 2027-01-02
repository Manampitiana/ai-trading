import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { api } from '../api'
import JournalStats from '../components/JournalStats'

type Trade = {
  id: number
  symbol: string
  mode: string
  direction: string
  entry: number
  stop_loss: number
  exit_price: number | null
  notes: string | null
  r: number | null
  created_at: string
}

const field =
  'mt-1 w-full rounded-xl border border-slate-200 bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10'

const button =
  'rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'

export default function Journal() {
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [closingId, setClosingId] = useState<number | null>(null)
  const [filter, setFilter] = useState('all')

  const load = useCallback(async () => {
    try {
      const data = await api('/journal-trades')
      setTrades(data)
      setError('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function send(
    e: FormEvent<HTMLFormElement>,
    path: string,
    method: string
  ) {
    e.preventDefault()

    const form = e.currentTarget
    const isClosing = method === 'PATCH'

    setError('')

    if (isClosing) {
      const id = Number(path.split('/').pop())
      setClosingId(id)
    } else {
      setSaving(true)
    }

    try {
      const data = Object.fromEntries(new FormData(form))

      await api(path, {
        method,
        body: JSON.stringify(data),
      })

      form.reset()
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
      setClosingId(null)
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Supprimer définitivement ce trade du journal ?')) return

    setError('')

    try {
      await api(`/journal-trades/${id}`, {
        method: 'DELETE',
      })

      await load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const stats = useMemo(() => {
    const closed = trades.filter((t) => t.r !== null)
    const open = trades.filter((t) => t.r === null)

    const winners = closed.filter((t) => t.r! > 0)
    const losers = closed.filter((t) => t.r! < 0)

    const paper = closed.filter((t) => t.mode === 'paper')
    const real = closed.filter((t) => t.mode === 'reel')

    const sumR = (items: Trade[]) =>
      items.reduce((sum, t) => sum + (t.r ?? 0), 0)

    return {
      total: trades.length,
      closed: closed.length,
      open: open.length,
      winners: winners.length,
      losers: losers.length,
      winRate: closed.length
        ? Math.round((winners.length / closed.length) * 100)
        : 0,
      paper: sumR(paper),
      real: sumR(real),
      paperCount: paper.length,
      realCount: real.length,
      result: sumR(closed),
    }
  }, [trades])

  const visibleTrades = trades.filter((t) => {
    if (filter === 'open') return t.r === null
    if (filter === 'closed') return t.r !== null
    if (filter === 'paper') return t.mode === 'paper'
    if (filter === 'reel') return t.mode === 'reel'
    return true
  })

  const formatDate = (date: string) =>
    new Date(date).toLocaleString('fr-FR', {
      dateStyle: 'short',
      timeStyle: 'short',
    })

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-12">

      {/* HEADER */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">
            Trading workspace
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Journal de trading
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Enregistrez vos positions et suivez vos performances.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-ink/50">Total des trades</p>
          <p className="mt-1 text-xl font-bold text-ink">
            {stats.total}
          </p>
        </div>
      </section>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="font-semibold underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-ink">
            Vue d'ensemble
          </h2>
          <span className="text-xs text-ink/50">
            Toutes positions
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-ink/55">Trades clôturés</p>
            <p className="mt-3 text-3xl font-bold text-ink">
              {stats.closed}
            </p>
            <p className="mt-2 text-xs text-ink/50">
              Sur {stats.total} trades
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-ink/55">Win rate</p>
            <p className="mt-3 text-3xl font-bold text-bull">
              {stats.winRate}%
            </p>
            <p className="mt-2 text-xs text-ink/50">
              {stats.winners} trades gagnants
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-ink/55">Trades perdants</p>
            <p className="mt-3 text-3xl font-bold text-bear">
              {stats.losers}
            </p>
            <p className="mt-2 text-xs text-ink/50">
              Positions en perte
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-ink/55">Trades ouverts</p>
            <p className="mt-3 text-3xl font-bold text-ink">
              {stats.open}
            </p>
            <p className="mt-2 text-xs text-ink/50">
              En attente de clôture
            </p>
          </div>

        </div>
      </section>

      {/* PAPER / REAL PERFORMANCE */}
      <section className="grid gap-4 md:grid-cols-2">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">
                Paper trading
              </p>
              <p className="mt-2 text-sm text-ink/60">
                Résultat simulé
              </p>
            </div>
            <span className="rounded-xl bg-paper px-3 py-2 text-lg">
              ◈
            </span>
          </div>

          <p className={`mt-5 text-3xl font-bold ${
            stats.paper > 0
              ? 'text-bull'
              : stats.paper < 0
                ? 'text-bear'
                : 'text-ink'
          }`}>
            {stats.paper > 0 ? '+' : ''}
            {stats.paper.toFixed(2)}R
          </p>

          <p className="mt-2 text-xs text-ink/50">
            {stats.paperCount} trades clôturés
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">
                Real trading
              </p>
              <p className="mt-2 text-sm text-ink/60">
                Résultat réel enregistré
              </p>
            </div>
            <span className="rounded-xl bg-paper px-3 py-2 text-lg">
              ◉
            </span>
          </div>

          <p className={`mt-5 text-3xl font-bold ${
            stats.real > 0
              ? 'text-bull'
              : stats.real < 0
                ? 'text-bear'
                : 'text-ink'
          }`}>
            {stats.real > 0 ? '+' : ''}
            {stats.real.toFixed(2)}R
          </p>

          <p className="mt-2 text-xs text-ink/50">
            {stats.realCount} trades clôturés · Hors frais
          </p>
        </div>

      </section>

      <JournalStats trades={trades} />

      {/* ADD TRADE */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">
            Nouvelle position
          </p>

          <h2 className="mt-1 text-lg font-bold text-ink">
            Ajouter un trade
          </h2>

          <p className="mt-1 text-xs text-ink/50">
            Renseignez les informations de votre position.
          </p>
        </div>

        <form
          onSubmit={(e) => send(e, '/journal-trades', 'POST')}
          className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3"
        >

          <label className="block text-sm font-medium text-ink">
            Symbole
            <input
              name="symbol"
              required
              defaultValue="XAUUSD"
              maxLength={20}
              className={field}
              placeholder="XAUUSD"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Type de compte
            <select name="mode" className={field}>
              <option value="paper">Paper Trading</option>
              <option value="reel">Real Trading</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-ink">
            Direction
            <select name="direction" className={field}>
              <option value="BUY">BUY</option>
              <option value="SELL">SELL</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-ink">
            Prix d'entrée
            <input
              name="entry"
              type="number"
              step="any"
              required
              min="0"
              className={field}
              placeholder="Ex : 2650.50"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Stop Loss
            <input
              name="stop_loss"
              type="number"
              step="any"
              required
              min="0"
              className={field}
              placeholder="Ex : 2640.00"
            />
          </label>

          <label className="block text-sm font-medium text-ink sm:col-span-2 lg:col-span-3">
            Notes de trading
            <textarea
              name="notes"
              rows={3}
              className={field}
              placeholder="Pourquoi avez-vous pris ce trade ? BOS, CHoCH, Retest, Engulfing... Quel était votre état d'esprit ?"
            />
          </label>

          <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink/50">
              Vérifiez votre Entry et votre Stop Loss avant l'enregistrement.
            </p>

            <button
              type="submit"
              disabled={saving}
              className={button}
            >
              {saving ? 'Enregistrement...' : '+ Ajouter le trade'}
            </button>
          </div>

        </form>
      </section>

      {/* TRADE HISTORY */}
      <section>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Historique des positions
            </h2>
            <p className="mt-1 text-xs text-ink/50">
              Consultez et gérez vos trades.
            </p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filtrer les trades"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none"
          >
            <option value="all">Tous les trades</option>
            <option value="open">Trades ouverts</option>
            <option value="closed">Trades clôturés</option>
            <option value="paper">Paper Trading</option>
            <option value="reel">Real Trading</option>
          </select>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-ink" />
            <p className="mt-3 text-sm text-ink/50">
              Chargement des trades...
            </p>
          </div>
        ) : visibleTrades.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
            <p className="text-3xl text-ink/30">◷</p>
            <h3 className="mt-3 font-bold text-ink">
              Aucun trade disponible
            </h3>
            <p className="mt-2 text-sm text-ink/50">
              Ajoutez une position ou modifiez votre filtre.
            </p>
          </div>
        ) : (
          <div className="space-y-3">

            {visibleTrades.map((t) => (
              <article
                key={t.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5"
              >

                {/* TRADE HEADER */}
                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold ${
                      t.direction === 'BUY'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}>
                      {t.direction === 'BUY' ? '↗' : '↘'}
                    </div>

                    <div>
                      <h3 className="font-bold text-ink">
                        {t.symbol}
                      </h3>
                      <p className="mt-1 text-xs text-ink/50">
                        {formatDate(t.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      t.direction === 'BUY'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}>
                      {t.direction}
                    </span>

                    <span className="rounded-lg bg-paper px-3 py-1.5 text-xs font-semibold text-ink">
                      {t.mode === 'paper' ? 'Paper' : 'Réel'}
                    </span>

                    <span className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      t.r === null
                        ? 'bg-amber-50 text-amber-700'
                        : t.r > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : t.r < 0
                            ? 'bg-red-50 text-red-700'
                            : 'bg-slate-100 text-slate-600'
                    }`}>
                      {t.r === null
                        ? 'Ouvert'
                        : t.r > 0
                          ? 'Gagnant'
                          : t.r < 0
                            ? 'Perdant'
                            : 'Break-even'}
                    </span>
                  </div>
                </div>

                {/* TRADE DETAILS */}
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-paper p-3 sm:grid-cols-4">

                  <div>
                    <p className="text-xs text-ink/50">Entry</p>
                    <p className="mt-1 font-bold text-ink">
                      {t.entry}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink/50">Stop Loss</p>
                    <p className="mt-1 font-bold text-bear">
                      {t.stop_loss}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink/50">Exit Price</p>
                    <p className="mt-1 font-bold text-ink">
                      {t.exit_price ?? '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink/50">Résultat</p>
                    <p className={`mt-1 font-bold ${
                      t.r === null
                        ? 'text-ink'
                        : t.r > 0
                          ? 'text-bull'
                          : t.r < 0
                            ? 'text-bear'
                            : 'text-ink'
                    }`}>
                      {t.r === null
                        ? 'En cours'
                        : `${t.r > 0 ? '+' : ''}${t.r}R`}
                    </p>
                  </div>

                </div>

                {/* NOTES */}
                {t.notes && (
                  <div className="mt-4 rounded-xl border border-slate-100 p-3">
                    <p className="text-xs font-semibold text-ink/50">
                      Notes de trading
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
                      {t.notes}
                    </p>
                  </div>
                )}

                {/* ACTIONS */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                  {t.r === null ? (
                    <form
                      onSubmit={(e) =>
                        send(e, `/journal-trades/${t.id}`, 'PATCH')
                      }
                      className="flex w-full flex-wrap gap-2 sm:w-auto"
                    >
                      <input
                        name="exit_price"
                        type="number"
                        step="any"
                        min="0"
                        required
                        aria-label="Prix de sortie"
                        placeholder="Prix de sortie"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-paper px-3 py-2.5 text-sm outline-none focus:border-ink sm:w-40"
                      />

                      <button
                        type="submit"
                        disabled={closingId === t.id}
                        className={button}
                      >
                        {closingId === t.id
                          ? 'Clôture...'
                          : 'Clôturer'}
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-ink/50">
                      Position clôturée
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => remove(t.id)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-bear transition hover:bg-red-50"
                  >
                    Supprimer
                  </button>

                </div>
              </article>
            ))}

          </div>
        )}
      </section>

    </div>
  )
}