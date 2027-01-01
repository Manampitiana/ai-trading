
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Badge from '../components/Badge'

type Analysis = {
  id: string
  created_at: string
  decision: string | null
  asset: { symbol: string }
  inputs: { timeframe: string }[]
}

type Trade = {
  mode: string
  r: number | null
}

export default function Dashboard() {
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api('/analyses'),
      api('/journal-trades'),
    ])
      .then(([a, t]) => {
        setAnalyses(a)
        setTrades(t)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const closed = trades.filter(
      (t) => t.mode === 'paper' && t.r !== null
    )

    const winners = closed.filter((t) => t.r! > 0).length
    const losers = closed.filter((t) => t.r! < 0).length

    const result = closed.reduce(
      (sum, t) => sum + (t.r ?? 0),
      0
    )

    const winRate = closed.length
      ? Math.round((winners / closed.length) * 100)
      : 0

    const open = trades.filter((t) => t.r === null).length

    return {
      closed: closed.length,
      winners,
      losers,
      result,
      winRate,
      open,
    }
  }, [trades])

  const cards = [
    {
      label: 'Trades paper clôturés',
      value: stats.closed,
      description: 'Positions terminées',
      icon: '↗',
      color: 'text-ink',
    },
    {
      label: 'Win rate',
      value: `${stats.winRate} %`,
      description: `${stats.winners} trades gagnants`,
      icon: '◎',
      color: 'text-bull',
    },
    {
      label: 'Résultat paper',
      value: `${stats.result > 0 ? '+' : ''}${stats.result.toFixed(2)}R`,
      description: `${stats.winners} gagnants · ${stats.losers} perdants`,
      icon: '◈',
      color: stats.result > 0
        ? 'text-bull'
        : stats.result < 0
          ? 'text-bear'
          : 'text-ink',
    },
    {
      label: 'Trades ouverts',
      value: stats.open,
      description: 'Positions non clôturées',
      icon: '◷',
      color: 'text-ink',
    },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-12">

      {/* HEADER */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">
            Trading workspace
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Tableau de bord
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Suivez vos analyses et vos performances de trading.
          </p>
        </div>

        <Link
          to="/analyse"
          className="inline-flex items-center justify-center rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
        >
          + Nouvelle analyse
        </Link>
      </section>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            className="font-semibold underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-ink" />
          <p className="text-sm text-ink/60">
            Chargement du tableau de bord...
          </p>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* STATISTICS */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">
                Vue d'ensemble
              </h2>
              <span className="text-xs text-ink/50">
                Paper trading
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink/55 sm:text-sm">
                      {card.label}
                    </p>

                    <span className={`text-xl ${card.color}`}>
                      {card.icon}
                    </span>
                  </div>

                  <p className={`mt-4 text-2xl font-bold tracking-tight sm:text-3xl ${card.color}`}>
                    {card.value}
                  </p>

                  <p className="mt-2 text-xs text-ink/50">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* PERFORMANCE */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">
                  Performance globale
                </p>
                <h2 className={`mt-2 text-3xl font-bold ${
                  stats.result > 0
                    ? 'text-bull'
                    : stats.result < 0
                      ? 'text-bear'
                      : 'text-ink'
                }`}>
                  {stats.result > 0 ? '+' : ''}
                  {stats.result.toFixed(2)}R
                </h2>
                <p className="mt-1 text-xs text-ink/50">
                  Résultat cumulé des trades paper clôturés
                </p>
              </div>

              <div className="rounded-xl bg-paper px-4 py-3 text-center">
                <p className="text-xs text-ink/50">Win rate</p>
                <p className="mt-1 text-2xl font-bold text-ink">
                  {stats.winRate}%
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs text-ink/60">
                <span>Gagnants</span>
                <span>{stats.winners} / {stats.closed}</span>
              </div>

              <div
                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={stats.winRate}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Pourcentage de trades gagnants"
              >
                <div
                  className="h-full rounded-full bg-bull transition-all"
                  style={{ width: `${stats.winRate}%` }}
                />
              </div>
            </div>

            {stats.closed === 0 && (
              <p className="mt-4 text-xs text-ink/50">
                Aucun trade paper clôturé pour le moment.
              </p>
            )}
          </section>

          {/* RECENT ANALYSES */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Dernières analyses
                </h2>
                <p className="mt-1 text-xs text-ink/50">
                  Vos analyses récentes du marché
                </p>
              </div>

              <Link
                to="/historique"
                className="text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-70"
              >
                Tout voir →
              </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {analyses.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {analyses.slice(0, 5).map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-paper/60 sm:px-5"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper font-bold text-ink">
                        {a.asset.symbol.slice(0, 1)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {a.asset.symbol}
                        </p>

                        <p className="mt-1 text-xs text-ink/50">
                          {a.inputs[0]?.timeframe ?? 'N/A'}
                          {' · '}
                          {new Date(a.created_at).toLocaleString('fr-FR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </p>
                      </div>

                      <Badge value={a.decision ?? 'En attente'} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-12 text-center">
                  <div className="mb-3 text-3xl text-ink/30">◷</div>
                  <h3 className="font-semibold text-ink">
                    Aucune analyse disponible
                  </h3>
                  <p className="mt-2 text-sm text-ink/50">
                    Commencez par analyser votre premier graphique.
                  </p>
                  <Link
                    to="/analyse"
                    className="mt-5 inline-flex rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white"
                  >
                    Analyser un graphique
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* QUICK ACTIONS */}
          <section>
            <h2 className="mb-4 text-base font-bold text-ink">
              Accès rapide
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to="/analyse"
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-paper text-xl text-ink">
                  ↗
                </div>
                <h3 className="font-bold text-ink">
                  Analyser un graphique
                </h3>
                <p className="mt-1 text-xs text-ink/55">
                  Identifier les structures et les configurations du marché.
                </p>
                <p className="mt-4 text-xs font-semibold text-ink">
                  Commencer →
                </p>
              </Link>

              <Link
                to="/historique"
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-paper text-xl text-ink">
                  ◷
                </div>
                <h3 className="font-bold text-ink">
                  Historique des analyses
                </h3>
                <p className="mt-1 text-xs text-ink/55">
                  Consulter vos anciennes analyses et leurs annotations.
                </p>
                <p className="mt-4 text-xs font-semibold text-ink">
                  Consulter →
                </p>
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
