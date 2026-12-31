import { Link } from 'react-router-dom'

const states = [
  ['BUY', 'Setup haussier validé', 'border-bull text-bull'],
  ['SELL', 'Setup baissier validé', 'border-bear text-bear'],
  ['WAIT', 'Confirmation attendue', 'border-wait text-wait'],
  ['NO TRADE', 'Aucun setup valide ou risque excessif', 'border-ink text-ink'],
  ['INCOMPLETE', 'Données insuffisantes', 'border-slate-500 text-slate-600'],
]

export default function Dashboard() {
  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Tableau de bord</h1>
      <section className="mt-6 rounded-lg bg-white p-6">
        <h2 className="text-lg font-medium">Aucune analyse pour le moment</h2>
        <p className="mt-1 max-w-prose text-ink/70">Importez une capture TradingView pour commencer.</p>
        <Link to="/analyse" className="mt-4 inline-block rounded-md bg-ink px-5 py-3 font-medium text-white">
          Analyser un graphique
        </Link>
      </section>
      <h2 className="mt-8 text-lg font-medium">Les cinq décisions possibles</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {states.map(([name, text, color]) => (
          <div key={name} className={`border-l-4 bg-white p-4 ${color}`}>
            <dt className="font-semibold">{name}</dt>
            <dd className="mt-1 text-sm text-ink/70">{text}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}