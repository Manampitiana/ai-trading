import { useState } from 'react'

// Taille d'un lot : à vérifier dans la fiche du contrat chez votre broker.
const CONTRACTS = { XAUUSD: 100, EURUSD: 100000, GBPUSD: 100000, BTCUSD: 1 }
const LOT_STEP = 0.01

const field =
  'mt-1 w-full rounded-xl border border-slate-200 bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10'

export default function Risk() {
  const [v, setV] = useState({ symbol: 'XAUUSD', contract: '100', capital: '', percent: '1', entry: '', stop: '', target: '', spread: '' })
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value })

  const [capital, percent, contract, entry, stop, target, spread] = [v.capital, v.percent, v.contract, v.entry, v.stop, v.target, v.spread].map(Number)
  const ready = capital > 0 && percent > 0 && contract > 0 && entry > 0 && stop > 0 && entry !== stop && spread >= 0

  const budget = (capital * percent) / 100
  const distance = Math.abs(entry - stop) + spread
  // arrondi vers le bas : le risque réel ne dépasse jamais le budget
  const lots = ready ? Math.floor(budget / (distance * contract) / LOT_STEP + 1e-9) * LOT_STEP : 0
  const risk = lots * distance * contract
  const targetOk = ready && target > 0 && (entry > stop ? target > entry : target < entry)
  const rr = targetOk ? (Math.abs(target - entry) - spread) / distance : null

  const input = (key: keyof typeof v, label: string, placeholder = '') => (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input type="number" inputMode="decimal" min="0" step="any" value={v[key]} onChange={set(key)} placeholder={placeholder} className={field} />
    </label>
  )

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-12">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/50">Trading workspace</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">Calcul du risque</h1>
        <p className="mt-2 text-sm text-ink/60">Taille de position pour un compte en USD. Aucun ordre n’est passé.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-start">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Nouvelle position</p>
            <h2 className="mt-1 text-lg font-bold text-ink">Paramètres du trade</h2>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-ink">
            Symbole
            <select
              value={v.symbol}
              onChange={(e) => setV({ ...v, symbol: e.target.value, contract: String(CONTRACTS[e.target.value as keyof typeof CONTRACTS]), entry: '', stop: '', target: '', spread: '' })}
              className={field}
            >
              {Object.keys(CONTRACTS).map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {input('contract', 'Unités pour 1 lot')}
          {input('capital', 'Capital (USD)', '1000')}
          {input('percent', 'Risque par trade (%)')}
          {input('entry', 'Entry')}
          {input('stop', 'Stop Loss')}
          {input('target', 'Take Profit (facultatif)')}
          {input('spread', 'Spread en prix (facultatif)', 'ex. 0.30')}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-live="polite">
          <h2 className="font-bold text-ink">Résultat</h2>
          {!ready && <p className="mt-2 text-sm text-ink/60">Renseignez le capital, le risque, l’Entry et le Stop Loss.</p>}
          {ready && lots < LOT_STEP && (
            <p className="mt-3 rounded-xl bg-bear/10 p-3 text-sm text-bear">
              Ne prenez pas ce trade : le lot minimum ({LOT_STEP}) risquerait {(LOT_STEP * distance * contract).toFixed(2)} USD, plus que votre limite de {budget.toFixed(2)} USD.
            </p>
          )}
          {ready && lots >= LOT_STEP && (
            <dl className="mt-3 space-y-3">
              <div><dt className="text-xs text-ink/50">Taille de position</dt><dd className="text-3xl font-bold text-ink">{lots.toFixed(2)} lot</dd></div>
              <div><dt className="text-xs text-ink/50">Perte si le SL est touché</dt><dd className="font-semibold text-bear">{risk.toFixed(2)} USD</dd></div>
              {rr !== null && (
                <div><dt className="text-xs text-ink/50">Gain si le TP est touché</dt><dd className="font-semibold text-bull">{(risk * rr).toFixed(2)} USD (R:R 1:{rr.toFixed(1)})</dd></div>
              )}
            </dl>
          )}
          {target > 0 && ready && !targetOk && <p className="mt-3 text-sm text-wait">Le TP est du mauvais côté de l’Entry.</p>}
          {percent > 2 && <p className="mt-3 text-sm text-wait">Au-delà de 2 % par trade, quelques pertes d’affilée entament fortement le capital.</p>}
          <p className="mt-4 text-xs text-ink/50">Hors commission, swap et slippage. Un gap peut faire perdre plus que prévu.</p>
        </section>
      </div>
    </div>
  )
}