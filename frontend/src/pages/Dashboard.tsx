import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Badge from '../components/Badge'

type Analysis = { id: string; created_at: string; decision: string | null; asset: { symbol: string }; inputs: { timeframe: string }[] }
type Trade = { mode: string; r: number | null }

export default function Dashboard() {
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [trades, setTrades] = useState<Trade[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api('/analyses'), api('/journal-trades')])
      .then(([a, t]) => { setAnalyses(a); setTrades(t) })
      .catch((e: Error) => setError(e.message))
  }, [])

  const closed = trades.filter((t) => t.mode === 'paper' && t.r !== null)
  const stats = [
    ['Trades paper clôturés', closed.length],
    ['Trades gagnants', closed.length ? `${Math.round((100 * closed.filter((t) => t.r! > 0).length) / closed.length)} %` : 'aucun trade'],
    ['Résultat paper', `${closed.reduce((s, t) => s + t.r!, 0).toFixed(2)}R`],
    ['Trades ouverts', trades.filter((t) => t.r === null).length],
  ]

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Tableau de bord</h1>
      {error && <p role="alert" className="mt-4 text-bear">{error}</p>}
      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white p-4">
            <dt className="text-sm text-ink/70">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-8 text-lg font-medium">Dernières analyses</h2>
      <ul className="mt-3 divide-y divide-slate-200 rounded-lg bg-white">
        {analyses.slice(0, 5).map((a) => (
          <li key={a.id} className="flex flex-wrap justify-between gap-2 p-4">
            <span className="font-medium">{a.asset.symbol} {a.inputs[0]?.timeframe}</span>
            <span className="text-sm text-ink/70">{new Date(a.created_at).toLocaleString('fr-FR')}</span>
            <Badge value={a.decision ?? 'En attente'} />
          </li>
        ))}
      </ul>
      <Link to="/analyse" className="mt-4 inline-block rounded-md bg-ink px-5 py-3 font-medium text-white">
        Analyser un graphique
      </Link>
    </>
  )
}