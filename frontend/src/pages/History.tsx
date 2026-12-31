import { useEffect, useState } from 'react'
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
    context?: { timeframe: string; direction: string | null; annotated?: boolean } | null
    annotated?: boolean
    structure?: {
      trend: string
      fibonacci?: { high: number; low: number; levels: { ratio: number; price: number }[] } | null
      scenarios?: { up: number | null; down: number | null }
      candles: number
      rule: string
      levels?: { kind: string; price: number; touches: number }[]
      order_blocks?: { direction: string; low: number; high: number; mitigated: boolean }[]
      retests?: { level: number; candles_ago: number; failed?: boolean }[]
      decision?: {
        reasons: string[]
        setup?: { entry: number; stop_loss: number; targets: number[]; rr: number } | null
      }
      engulfings?: { direction: string; candles_ago: number }[]
      events: { type: string; direction: string; level: number; candles_ago: number }[]
    } | null
    ocr?: { timeframe: string | null; scale: { labels: number } | null } | null
  } | null
  asset: { symbol: string }
  inputs: { timeframe: string }[]
}

const uses = (a: Analysis, name: string) => a.strategies.some((s) => s.startsWith(name))

const labels: Record<string, string> = {
  draft: 'En attente d’analyse',
  queued: 'En file d’attente',
  processing: 'Contrôle en cours',
  checked: 'Qualité contrôlée',
  failed: 'Échec du contrôle',
}

export default function History() {
  const [items, setItems] = useState<Analysis[] | null>(null)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState('')
  const [search, setSearch] = useState('')

  async function remove(id: string) {
    if (!window.confirm('Supprimer cette analyse et ses images ?')) return
    try {
      await api(`/analyses/${id}`, { method: 'DELETE' })
      setItems((list) => list?.filter((a) => a.id !== id) ?? null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    const load = () => api('/analyses').then(setItems).catch((e: Error) => setError(e.message))
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Historique</h1>
      {error && <p role="alert" className="mt-6 text-bear">{error}</p>}
      {!items && !error && <p className="mt-6">Chargement…</p>}
      {items?.length === 0 && (
        <p className="mt-6 rounded-lg bg-white p-6">
          Aucune analyse enregistrée. <Link to="/analyse" className="underline">Analyser un graphique</Link>
        </p>
      )}
      {!!items?.length && (
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher" placeholder="Rechercher un symbole ou une décision" className="mt-6 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base sm:max-w-sm" />
      )}
      <ul className="mt-4 space-y-3">
        {items?.filter((a) => `${a.asset.symbol} ${a.inputs[0]?.timeframe} ${a.decision ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())).map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:py-3">
            <span className="mr-auto">
              <span className="block font-semibold">{a.asset.symbol} <span className="font-normal text-ink/60">{a.inputs[0]?.timeframe}</span></span>
              <span className="block text-xs text-ink/60">{new Date(a.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </span>
            <Badge value={a.decision ?? labels[a.status]} />
            {(a.decision === 'BUY' || a.decision === 'SELL') && <span className="text-xs text-wait">expérimental</span>}
            {a.quality?.issues.map((issue) => <p key={issue} className="w-full text-sm text-wait">{issue}</p>)}
            <div className="flex w-full justify-between gap-5 border-t border-slate-100 pt-1 text-sm sm:w-auto sm:border-0 sm:pt-0">
              <button type="button" onClick={() => setOpened(opened === a.id ? '' : a.id)} aria-expanded={opened === a.id} className="py-2 underline">
                {opened === a.id ? 'Masquer les détails' : 'Voir les détails'}
              </button>
              <button type="button" onClick={() => remove(a.id)} className="py-2 text-bear underline">Supprimer</button>
            </div>
            {opened === a.id && (<>
            {a.quality?.context && (
              <p className="w-full text-sm font-medium">
                Contexte {a.quality.context.timeframe} : {a.quality.context.direction === 'bullish' ? 'dernière cassure haussière' : a.quality.context.direction === 'bearish' ? 'dernière cassure baissière' : 'non lisible'}.
              </p>
            )}
            {a.quality?.structure && (
              <div className="w-full text-sm">
                <p>Tendance {a.quality.structure.trend}, {a.quality.structure.candles} bougies lues. {a.quality.structure.rule}.</p>
                {uses(a, 'Structure') && <ul>
                  {a.quality.structure.events.map((e, i) => (
                    <li key={i} className={e.direction === 'bullish' ? 'text-bull' : 'text-bear'}>
                      {e.type} {e.direction === 'bullish' ? 'haussier' : 'baissier'} au niveau ≈ {price(e.level)}, il y a {e.candles_ago} bougies
                    </li>
                  ))}
                </ul>}
                <ul className="mt-2 text-ink/80">
                  {a.quality.structure.levels?.filter(() => uses(a, 'Price Action')).map((l) => (
                    <li key={l.price}>{l.kind} ≈ {price(l.price)} ({l.touches} touches)</li>
                  ))}
                  {a.quality.structure.order_blocks?.filter(() => uses(a, 'Smart Money')).map((b) => (
                    <li key={b.low}>Order Block {b.direction === 'bullish' ? 'haussier' : 'baissier'} ≈ {price(b.low)} – {price(b.high)}{b.mitigated && ', déjà revisité'}</li>
                  ))}
                  {a.quality.structure.retests?.filter(() => uses(a, 'Price Action')).map((r, i) => (
                    <li key={i}>Retest {r.failed ? 'échoué' : 'tenu'} de ≈ {price(r.level)}, il y a {r.candles_ago} bougies</li>
                  ))}
                  {a.quality.structure.engulfings?.filter(() => uses(a, 'Price Action')).map((g) => (
                    <li key={g.candles_ago}>Engulfing {g.direction === 'bullish' ? 'haussier' : 'baissier'}, il y a {g.candles_ago} bougies</li>
                  ))}
                </ul>
              </div>
            )}
            {uses(a, 'Fibonacci') && a.quality?.structure?.fibonacci && (
              <p className="w-full text-sm">
                Fibonacci, de ≈ {price(a.quality.structure.fibonacci.low)} à ≈ {price(a.quality.structure.fibonacci.high)} : {a.quality.structure.fibonacci.levels.map((l) => `${l.ratio} → ${price(l.price)}`).join(', ')}
              </p>
            )}
            {a.quality?.structure?.scenarios && (
              <div className="grid w-full gap-3 text-sm sm:grid-cols-2">
                {([['haussier', a.quality.structure.scenarios.up, a.quality.structure.scenarios.down, 'au-dessus', 'en dessous', 'border-bull'],
                  ['baissier', a.quality.structure.scenarios.down, a.quality.structure.scenarios.up, 'en dessous', 'au-dessus', 'border-bear']] as const).map(([name, go, stop, goSide, stopSide, border]) => (
                  <div key={name} className={`border-l-4 bg-paper p-3 ${border}`}>
                    <p className="font-medium">Scénario {name}</p>
                    <p>Activation : {go === null ? 'aucun niveau visible' : `clôture ${goSide} de ≈ ${price(go)}`}</p>
                    <p>Invalidation : {stop === null ? 'aucun niveau visible' : `clôture ${stopSide} de ≈ ${price(stop)}`}</p>
                  </div>
                ))}
              </div>
            )}
            {a.quality?.structure?.engulfings?.length === 0 && (
              <p className="w-full text-sm text-ink/70">Confirmation : aucun engulfing sur les 3 dernières bougies clôturées.</p>
            )}
            {a.quality?.structure?.decision && (
              <div className="w-full rounded-md border-l-4 border-ink bg-paper p-3 text-sm">
                <p className="mb-1 font-medium text-wait">Expérimental : ces règles ont perdu sur les données de 2025 (-17,4R sur 115 trades). Ne tradez pas sur ce seul signal.</p>
                {a.quality.structure.decision.reasons.map((r) => <p key={r}>{r}</p>)}
                {a.quality.structure.decision.setup && (
                  <p className="mt-1 font-medium">
                    Entry {price(a.quality.structure.decision.setup.entry)}, SL {price(a.quality.structure.decision.setup.stop_loss)}, {a.quality.structure.decision.setup.targets.map((t, i) => `TP${i + 1} ${price(t)}`).join(', ')}, R:R 1:{a.quality.structure.decision.setup.rr}
                  </p>
                )}
              </div>
            )}
            {a.quality?.annotated && <AnnotatedImage id={a.id} />}
            {a.quality?.context?.annotated && <AnnotatedImage id={a.id} context={a.quality.context.timeframe} />}
            {a.quality?.ocr && (
              <p className="w-full text-sm text-ink/70">
                Timeframe lu : {a.quality.ocr.timeframe ?? 'illisible'}. Échelle des prix : {a.quality.ocr.scale ? `calibrée sur ${a.quality.ocr.scale.labels} repères` : 'non fiable'}.
              </p>
            )}
            {a.quality?.ocr?.timeframe && a.quality.ocr.timeframe !== a.inputs[0]?.timeframe && (
              <p className="w-full text-sm text-bear">Le timeframe lu ne correspond pas à celui que vous avez choisi.</p>
            )}
            </>)}
          </li>
        ))}
      </ul>
    </>
  )
}