import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { price } from '../price'
import Badge from '../components/Badge'
import AnnotatedImage from '../components/AnnotatedImage'

type Analysis = {
  id: string
  created_at: string
  decision: string | null
  strategies: string[]
  status: string
  quality: {
    issues: string[]
    engine?: {
      version: string
      swing: number
      min_rr: number
      max_break_age: number
    }
    context?: {
      timeframe: string
      direction: string | null
      annotated?: boolean
    } | null
    annotated?: boolean
    source?: string
    period?: string[]
    candles?: number
    structure?: {
      trend: string
      liquidity?: { type: string; price: number }[]
      rejections?: { direction: string; candles_ago: number }[]
      fibonacci?: {
        high: number
        low: number
        levels: { ratio: number; price: number }[]
      } | null
      scenarios?: { up: number | null; down: number | null }
      candles: number
      rule: string
      levels?: { kind: string; price: number; touches: number }[]
      order_blocks?: {
        direction: string
        low: number
        high: number
        mitigated: boolean
      }[]
      retests?: {
        level: number
        candles_ago: number
        failed?: boolean
      }[]
      decision?: {
        reasons: string[]
        setup?: {
          entry: number
          stop_loss: number
          targets: number[]
          rr: number
        } | null
      }
      engulfings?: { direction: string; candles_ago: number }[]
      events: {
        type: string
        direction: string
        level: number
        candles_ago: number
      }[]
    } | null
    ocr?: {
      timeframe: string | null
      scale: { labels: number } | null
    } | null
  } | null
  asset: { symbol: string }
  inputs: { timeframe: string }[]
}

const uses = (a: Analysis, name: string) =>
  a.strategies.some((s) => s.startsWith(name))

const labels: Record<string, string> = {
  draft: 'En attente',
  queued: 'En file d’attente',
  processing: 'Analyse en cours',
  checked: 'Analyse terminée',
  failed: 'Échec',
}

export default function History() {
  const [items, setItems] = useState<Analysis[] | null>(null)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const load = () =>
      api('/analyses')
        .then(setItems)
        .catch((e: Error) => setError(e.message))

    load()
    const timer = setInterval(load, 5000)

    return () => clearInterval(timer)
  }, [])

  const filtered = useMemo(() => {
    return (items ?? []).filter((a) => {
      const query = `${a.asset.symbol} ${
        a.inputs[0]?.timeframe ?? ''
      } ${a.decision ?? ''}`.toLowerCase()

      const matchesSearch = query.includes(search.trim().toLowerCase())

      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'BUY' && a.decision === 'BUY') ||
        (filter === 'SELL' && a.decision === 'SELL') ||
        (filter === 'OTHER' && a.decision !== 'BUY' && a.decision !== 'SELL')

      return matchesSearch && matchesFilter
    })
  }, [items, search, filter])

  const total = items?.length ?? 0
  const buys = items?.filter((a) => a.decision === 'BUY').length ?? 0
  const sells = items?.filter((a) => a.decision === 'SELL').length ?? 0
  const others = total - buys - sells

  async function remove() {
    if (!deleteTarget || deleting) return

    setDeleting(true)

    try {
      await api(`/analyses/${deleteTarget}`, { method: 'DELETE' })
      setItems((list) => list?.filter((a) => a.id !== deleteTarget) ?? null)
      if (opened === deleteTarget) setOpened('')
      setDeleteTarget(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-12">

      {/* HEADER */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">
            Trading workspace
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Historique
          </h1>
          <p className="mt-2 text-sm text-ink/60">
            Retrouvez et consultez toutes vos analyses de marché.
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

      {/* STATISTICS */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        {[
          { label: 'Total analyses', value: total, color: 'text-ink' },
          { label: 'BUY signals', value: buys, color: 'text-bull' },
          { label: 'SELL signals', value: sells, color: 'text-bear' },
          { label: 'Autres statuts', value: others, color: 'text-ink/60' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
          >
            <p className="text-xs font-medium text-ink/55 sm:text-sm">
              {stat.label}
            </p>
            <p className={`mt-2 text-2xl font-bold ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* SEARCH AND FILTER */}
      {!!items?.length && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div className="w-full lg:max-w-md">
              <label className="mb-2 block text-xs font-semibold text-ink/60">
                RECHERCHER UNE ANALYSE
              </label>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ex : XAUUSD, EURUSD, BUY..."
                className="w-full rounded-xl border border-slate-200 bg-paper px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-ink focus:ring-2 focus:ring-ink/10"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                ['ALL', 'Toutes'],
                ['BUY', 'BUY'],
                ['SELL', 'SELL'],
                ['OTHER', 'Autres'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    filter === value
                      ? 'bg-ink text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-ink/65 hover:bg-paper'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* LOADING */}
      {!items && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-ink" />
          <p className="text-sm text-ink/60">Chargement des analyses...</p>
        </div>
      )}

      {/* EMPTY STATE */}
      {items?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-paper text-2xl">
            ◷
          </div>
          <h2 className="text-lg font-bold text-ink">
            Aucune analyse enregistrée
          </h2>
          <p className="mt-2 text-sm text-ink/60">
            Vos futures analyses apparaîtront ici.
          </p>
          <Link
            to="/analyse"
            className="mt-6 inline-flex rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white"
          >
            Analyser un graphique
          </Link>
        </div>
      )}

      {/* ANALYSIS LIST */}
      <section className="space-y-4">

        {items?.length ? (
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">
              Vos analyses
            </h2>
            <span className="text-xs text-ink/50">
              {filtered.length} résultat(s)
            </span>
          </div>
        ) : null}

        {filtered.map((a) => {
          const isOpen = opened === a.id
          const timeframe = a.inputs[0]?.timeframe ?? 'N/A'

          return (
            <article
              key={a.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              {/* CARD HEADER */}
              <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">

                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-lg font-bold text-ink">
                    {a.asset.symbol.slice(0, 1)}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-ink">
                      {a.asset.symbol}
                    </h3>
                    <p className="mt-1 text-xs text-ink/55">
                      {timeframe} · {new Date(a.created_at).toLocaleString('fr-FR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge value={a.decision ?? labels[a.status] ?? a.status} />

                  {(a.decision === 'BUY' || a.decision === 'SELL') && (
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase text-amber-700">
                      Expérimental
                    </span>
                  )}
                </div>

                <div className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:w-auto sm:border-0 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => setOpened(isOpen ? '' : a.id)}
                    aria-expanded={isOpen}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-ink transition hover:bg-paper"
                  >
                    {isOpen ? 'Masquer les détails ↑' : 'Voir les détails ↓'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(a.id)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-bear transition hover:bg-red-50"
                  >
                    Supprimer
                  </button>
                </div>
              </div>

              {/* ISSUES */}
              {a.quality?.issues?.length ? (
                <div className="border-t border-amber-100 bg-amber-50/60 px-5 py-3">
                  {a.quality.issues.map((issue) => (
                    <p key={issue} className="text-xs text-amber-800">
                      • {issue}
                    </p>
                  ))}
                </div>
              ) : null}

              {/* DETAILS */}
              {isOpen && (
                <div className="space-y-5 border-t border-slate-200 bg-paper/50 p-4 sm:p-6">

                  {/* CONTEXT */}
                  {a.quality?.context && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Contexte du marché
                      </h4>
                      <p className="text-sm font-medium text-ink">
                        Timeframe : {a.quality.context.timeframe}
                      </p>
                      <p className="mt-1 text-sm text-ink/70">
                        Direction : {
                          a.quality.context.direction === 'bullish'
                            ? 'Haussière'
                            : a.quality.context.direction === 'bearish'
                              ? 'Baissière'
                              : 'Non lisible'
                        }
                      </p>
                    </div>
                  )}

                  {/* STRUCTURE */}
                  {a.quality?.structure && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Market Structure
                      </h4>

                      <p className="text-sm text-ink">
                        <strong>Tendance :</strong> {a.quality.structure.trend}
                      </p>
                      <p className="mt-1 text-sm text-ink/70">
                        {a.quality.structure.candles} bougies analysées.
                      </p>
                      <p className="mt-2 text-sm text-ink/70">
                        {a.quality.structure.rule}
                      </p>

                      {uses(a, 'Structure') && (
                        <div className="mt-4 space-y-2">
                          <p className="text-xs font-bold uppercase text-ink/50">
                            BOS / CHoCH
                          </p>
                          {a.quality.structure.events.map((e, i) => (
                            <div
                              key={i}
                              className={`rounded-lg border-l-4 bg-paper p-3 text-sm ${
                                e.direction === 'bullish'
                                  ? 'border-bull'
                                  : 'border-bear'
                              }`}
                            >
                              <strong>{e.type}</strong>
                              {' · '}
                              {e.direction === 'bullish' ? 'Haussier' : 'Baissier'}
                              <p className="mt-1 text-xs text-ink/60">
                                Niveau ≈ {price(e.level)} · Il y a {e.candles_ago} bougie(s)
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* PRICE ACTION */}
                  {uses(a, 'Price Action') && a.quality?.structure && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Price Action
                      </h4>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {a.quality.structure.levels?.map((l) => (
                          <div key={l.price} className="rounded-lg bg-paper p-3">
                            <p className="text-xs text-ink/50">{l.kind}</p>
                            <p className="mt-1 font-bold text-ink">
                              {price(l.price)}
                            </p>
                            <p className="mt-1 text-xs text-ink/60">
                              {l.touches} touches
                            </p>
                          </div>
                        ))}

                        {a.quality.structure.retests?.map((r, i) => (
                          <div key={i} className="rounded-lg bg-paper p-3">
                            <p className="text-xs text-ink/50">Retest</p>
                            <p className="mt-1 font-semibold text-ink">
                              {r.failed ? 'Échoué' : 'Tenu'}
                            </p>
                            <p className="mt-1 text-xs text-ink/60">
                              Niveau {price(r.level)} · {r.candles_ago} bougie(s)
                            </p>
                          </div>
                        ))}

                        {a.quality.structure.engulfings?.map((g) => (
                          <div key={g.candles_ago} className="rounded-lg bg-paper p-3">
                            <p className="text-xs text-ink/50">Engulfing</p>
                            <p className={`mt-1 font-semibold ${
                              g.direction === 'bullish' ? 'text-bull' : 'text-bear'
                            }`}>
                              {g.direction === 'bullish' ? 'Bullish' : 'Bearish'}
                            </p>
                            <p className="mt-1 text-xs text-ink/60">
                              Il y a {g.candles_ago} bougie(s)
                            </p>
                          </div>
                        ))}

                        {a.quality.structure.rejections?.map((r) => (
                          <div key={r.candles_ago} className="rounded-lg bg-paper p-3">
                            <p className="text-xs text-ink/50">Rejection</p>
                            <p className={`mt-1 font-semibold ${
                              r.direction === 'bullish' ? 'text-bull' : 'text-bear'
                            }`}>
                              {r.direction === 'bullish' ? 'Bullish' : 'Bearish'}
                            </p>
                            <p className="mt-1 text-xs text-ink/60">
                              Il y a {r.candles_ago} bougie(s)
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SMART MONEY */}
                  {uses(a, 'Smart Money') && a.quality?.structure?.order_blocks?.length ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Smart Money Concepts
                      </h4>

                      {a.quality.structure.order_blocks.map((b) => (
                        <div key={b.low} className="mb-2 rounded-lg bg-paper p-3">
                          <p className="font-semibold text-ink">
                            {b.direction === 'bullish' ? 'Bullish' : 'Bearish'} Order Block
                          </p>
                          <p className="mt-1 text-sm text-ink/70">
                            {price(b.low)} – {price(b.high)}
                          </p>
                          <p className="mt-1 text-xs text-ink/50">
                            {b.mitigated ? 'Déjà revisité' : 'Non revisité'}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {/* FIBONACCI */}
                  {uses(a, 'Fibonacci') && a.quality?.structure?.fibonacci && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Fibonacci
                      </h4>

                      <p className="mb-3 text-sm text-ink/70">
                        De {price(a.quality.structure.fibonacci.low)} à{' '}
                        {price(a.quality.structure.fibonacci.high)}
                      </p>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {a.quality.structure.fibonacci.levels.map((l) => (
                          <div key={l.ratio} className="rounded-lg bg-paper p-3">
                            <p className="text-xs text-ink/50">{l.ratio}</p>
                            <p className="mt-1 font-bold text-ink">{price(l.price)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SCENARIOS */}
                  {a.quality?.structure?.scenarios && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Scénarios de marché
                      </h4>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {([
                          ['Haussier', a.quality.structure.scenarios.up,
                            a.quality.structure.scenarios.down, 'au-dessus', 'en dessous'],
                          ['Baissier', a.quality.structure.scenarios.down,
                            a.quality.structure.scenarios.up, 'en dessous', 'au-dessus'],
                        ] as const).map(([name, go, stop, goSide, stopSide]) => (
                          <div
                            key={name}
                            className={`rounded-xl border-l-4 bg-paper p-4 ${
                              name === 'Haussier' ? 'border-bull' : 'border-bear'
                            }`}
                          >
                            <h5 className="font-bold text-ink">{name}</h5>
                            <p className="mt-2 text-xs text-ink/70">
                              Activation : {go === null
                                ? 'Aucun niveau visible'
                                : `Clôture ${goSide} de ${price(go)}`}
                            </p>
                            <p className="mt-2 text-xs text-ink/70">
                              Invalidation : {stop === null
                                ? 'Aucun niveau visible'
                                : `Clôture ${stopSide} de ${price(stop)}`}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* DECISION */}
                  {a.quality?.structure?.decision && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Décision expérimentale
                      </h4>

                      <div className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                        Attention : les règles ont perdu sur les données de 2025
                        (-17,4R sur 115 trades). Ne tradez pas sur ce seul signal.
                      </div>

                      {a.quality.structure.decision.reasons.map((r, i) => (
                        <p key={i} className="mb-2 text-sm text-ink/80">
                          • {r}
                        </p>
                      ))}

                      {a.quality.structure.decision.setup && (
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {[
                            ['Entry', a.quality.structure.decision.setup.entry],
                            ['Stop Loss', a.quality.structure.decision.setup.stop_loss],
                            ...a.quality.structure.decision.setup.targets.map((t, i) => [
                              `TP${i + 1}`, t,
                            ]),
                          ].map(([label, value]) => (
                            <div key={String(label)} className="rounded-lg bg-paper p-3">
                              <p className="text-xs text-ink/50">{label}</p>
                              <p className="mt-1 text-sm font-bold text-ink">
                                {price(Number(value))}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ANNOTATED IMAGES */}
                  {(a.quality?.annotated || a.quality?.context?.annotated) && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/50">
                        Graphiques annotés
                      </h4>
                      {a.quality?.annotated && <AnnotatedImage id={a.id} />}
                      {a.quality?.context?.annotated && (
                        <div className="mt-4">
                          <AnnotatedImage
                            id={a.id}
                            context={a.quality.context.timeframe}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* LIQUIDITÉ */}
                  {uses(a, 'Smart Money') && !!a.quality?.structure?.liquidity?.length && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-ink/50">
                        Liquidité probable
                      </h4>
                      <ul className="mt-2 text-sm text-ink/70">
                        {a.quality.structure.liquidity.map((l) => (
                          <li key={`${l.type}-${l.price}`}>
                            {l.type === 'EQH' ? 'Equal highs' : 'Equal lows'} ≈ {price(l.price)}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-ink/50">Zone probable de stops : la liquidité réelle n’est pas visible sur un graphique.</p>
                    </div>
                  )}

                  {/* OHLC */}
                  {a.quality?.period && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-ink/50">
                        Données OHLC
                      </h4>
                      <p className="mt-2 text-sm text-ink/70">
                        {a.quality.candles} bougies, du {a.quality.period[0]} au {a.quality.period[1]} (heure du serveur MT5).
                      </p>
                    </div>
                  )}

                  {/* OCR */}
                  {a.quality?.ocr && a.quality.source !== 'ohlc' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-ink/50">
                        Reconnaissance du graphique
                      </h4>
                      <p className="mt-2 text-sm text-ink/70">
                        Timeframe : {a.quality.ocr.timeframe ?? 'Illisible'}
                      </p>
                      <p className="mt-1 text-sm text-ink/70">
                        Échelle des prix : {a.quality.ocr.scale
                          ? `Calibrée sur ${a.quality.ocr.scale.labels} repères`
                          : 'Non fiable'}
                      </p>

                      {a.quality.ocr.timeframe &&
                        a.quality.ocr.timeframe !== timeframe && (
                          <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                            Le timeframe lu ne correspond pas à celui sélectionné.
                          </p>
                        )}
                    </div>
                  )}

                  {/* ENGINE INFO */}
                  <p className="text-xs leading-relaxed text-ink/50">
                    {a.quality?.engine
                      ? `Moteur ${a.quality.engine.version} · Swing ${a.quality.engine.swing}/${a.quality.engine.swing} · R:R minimum 1:${a.quality.engine.min_rr} · Cassure de ${a.quality.engine.max_break_age} bougies maximum.`
                      : 'Version du moteur non enregistrée (analyse antérieure).'}
                  </p>

                </div>
              )}
            </article>
          )
        })}

        {/* NO SEARCH RESULTS */}
        {items?.length && filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="font-bold text-ink">Aucun résultat</h3>
            <p className="mt-2 text-sm text-ink/60">
              Essayez une autre recherche ou un autre filtre.
            </p>
            <button
              onClick={() => {
                setSearch('')
                setFilter('ALL')
              }}
              className="mt-4 text-sm font-semibold text-ink underline"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </section>

      {/* DELETE CONFIRMATION */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTarget(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-xl text-bear">
              !
            </div>

            <h3 id="delete-title" className="text-lg font-bold text-ink">
              Supprimer cette analyse ?
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-ink/60">
              Cette action supprimera l'analyse et ses images associées.
              Cette opération est irréversible.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-paper disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                onClick={remove}
                disabled={deleting}
                className="rounded-xl bg-bear px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? 'Suppression...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}