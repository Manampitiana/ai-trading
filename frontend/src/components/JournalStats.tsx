import { useState } from 'react'

type Trade = {
  symbol: string
  mode: string
  direction: string
  r: number | null
  created_at: string
  updated_at?: string
}

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
const signed = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(2)}R`
const tone = (n: number) => (n > 0 ? 'text-bull' : n < 0 ? 'text-bear' : 'text-ink')
const closedAt = (t: Trade) => new Date(t.updated_at ?? t.created_at)

function readLimit() {
  try {
    return Number(localStorage.getItem('daily-loss-limit')) || 3
  } catch {
    return 3
  }
}

function summary(trades: Trade[]) {
  let total = 0, peak = 0, drawdown = 0, streak = 0, worst = 0, gains = 0, losses = 0
  const curve = [0]
  for (const t of trades) {
    const r = t.r!
    total += r
    curve.push(total)
    peak = Math.max(peak, total)
    drawdown = Math.max(drawdown, peak - total)
    streak = r < 0 ? streak + 1 : 0
    worst = Math.max(worst, streak)
    if (r > 0) gains += r
    else losses -= r
  }
  return { total, curve, drawdown, worst, factor: losses ? gains / losses : null }
}

function groups(trades: Trade[], key: 'symbol' | 'direction') {
  return [...new Set(trades.map((t) => t[key]))].map((name) => {
    const list = trades.filter((t) => t[key] === name)
    return {
      name,
      count: list.length,
      win: Math.round((100 * list.filter((t) => t.r! > 0).length) / list.length),
      total: list.reduce((s, t) => s + t.r!, 0),
    }
  })
}

export default function JournalStats({ trades }: { trades: Trade[] }) {
  const [mode, setMode] = useState('paper')
  const [limit, setLimit] = useState(readLimit)

  const closed = trades
    .filter((t) => t.r !== null)
    .sort((a, b) => closedAt(a).getTime() - closedAt(b).getTime())
  const list = closed.filter((t) => t.mode === mode)
  const s = summary(list)

  const today = new Date().toDateString()
  const lostToday = closed.filter((t) => t.r! < 0 && closedAt(t).toDateString() === today && t.mode === mode).length

  const max = Math.max(...s.curve), min = Math.min(...s.curve)
  const points = s.curve
    .map((v, i) => `${(i / Math.max(s.curve.length - 1, 1)) * 100},${38 - ((v - min) / (max - min || 1)) * 36}`)
    .join(' ')

  function changeLimit(value: number) {
    setLimit(value)
    try {
      localStorage.setItem('daily-loss-limit', String(value))
    } catch {
      // le réglage reste valable pour cette visite
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Statistiques</h2>
        <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Type de trades" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm">
          <option value="paper">Paper Trading</option>
          <option value="reel">Real Trading</option>
        </select>
      </div>

      {lostToday >= limit && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          Limite atteinte : {lostToday} trade(s) perdant(s) aujourd’hui. Arrêtez-vous pour aujourd’hui.
        </p>
      )}

      <label className="flex flex-wrap items-center gap-2 text-sm text-ink/70">
        M’arrêter après
        <input type="number" min="1" max="20" value={limit} onChange={(e) => changeLimit(Math.max(1, Number(e.target.value) || 1))} className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2" />
        perte(s) dans la journée
      </label>

      {list.length === 0 ? (
        <p className={`${card} text-sm text-ink/50`}>Aucun trade clôturé de ce type.</p>
      ) : (
        <>
          <div className={card}>
            <div className="flex items-end justify-between">
              <p className="text-xs text-ink/50">Courbe cumulée ({list.length} trades)</p>
              <p className={`text-2xl font-bold ${tone(s.total)}`}>{signed(s.total)}</p>
            </div>
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Résultat cumulé : ${signed(s.total)}`} className={`mt-3 h-32 w-full ${tone(s.total)}`}>
              <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-ink/50">Moyenne par trade</dt><dd className="font-bold">{signed(s.total / list.length)}</dd></div>
              <div><dt className="text-xs text-ink/50">Profit factor</dt><dd className="font-bold">{s.factor === null ? 'aucune perte' : s.factor.toFixed(2)}</dd></div>
              <div><dt className="text-xs text-ink/50">Drawdown maximum</dt><dd className="font-bold text-bear">{s.drawdown.toFixed(2)}R</dd></div>
              <div><dt className="text-xs text-ink/50">Pertes d’affilée</dt><dd className="font-bold">{s.worst}</dd></div>
            </dl>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(['symbol', 'direction'] as const).map((key) => (
              <div key={key} className={card}>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Par {key === 'symbol' ? 'symbole' : 'direction'}</p>
                <ul className="mt-2 divide-y divide-slate-100">
                  {groups(list, key).map((g) => (
                    <li key={g.name} className="flex justify-between gap-3 py-2 text-sm">
                      <span className="font-semibold">{g.name}</span>
                      <span className="text-ink/50">{g.count} trades · {g.win} %</span>
                      <span className={`font-bold ${tone(g.total)}`}>{signed(g.total)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {list.length < 50 && <p className="text-xs text-ink/50">Moins de 50 trades : ces chiffres sont encore trop fragiles pour conclure.</p>}
        </>
      )}
    </section>
  )
}