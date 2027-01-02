import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import NewsFilter from '../components/NewsFilter'

const MAX_SIZE = 10 * 1024 * 1024

const TYPES = ['image/png', 'image/jpeg', 'image/webp']

const STRATEGIES = [
  {
    name: 'Structure (BOS / CHoCH)',
    description: 'Détecter les cassures de structure et les changements de tendance.',
    icon: '↗',
  },
  {
    name: 'Smart Money Concepts',
    description: 'Identifier les Order Blocks et les zones importantes.',
    icon: '◈',
  },
  {
    name: 'Price Action',
    description: 'Étudier les bougies, Rejection, Engulfing et Retest.',
    icon: '⌁',
  },
  {
    name: 'Fibonacci',
    description: 'Identifier les niveaux de retracement et d’extension.',
    icon: 'φ',
  },
]

const field =
  'mt-2 w-full rounded-xl border border-slate-200 bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10'

const SYMBOLS = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'BTCUSD']
const OTHER = 'autre'

export default function NewAnalysis() {
  const [file, setFile] = useState<File | null>(null)
  const [contextFile, setContextFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [busy, setBusy] = useState(false)
  const [symbol, setSymbol] = useState(SYMBOLS[0])
  const [csvFile, setCsvFile] = useState<File | null>(null)

  const navigate = useNavigate()

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }

    const url = URL.createObjectURL(file)
    setPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [file])

  function validateImage(f: File): string | null {
    if (!TYPES.includes(f.type)) {
      return 'Format refusé. Choisissez une image PNG, JPG ou WebP.'
    }

    if (f.size > MAX_SIZE) {
      return 'Image trop lourde. La limite est de 10 Mo.'
    }

    return null
  }

  function pick(f?: File) {
    if (!f) return

    const validation = validateImage(f)

    if (validation) {
      setError(validation)
      return
    }

    setError('')
    setWarning('')
    setFile(f)
  }

  function pickContext(f?: File) {
    if (!f) {
      setContextFile(null)
      return
    }

    const validation = validateImage(f)

    if (validation) {
      setError(`Image de contexte : ${validation}`)
      return
    }

    setError('')
    setContextFile(f)
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!file && !csvFile) {
      setError('Veuillez choisir une image ou un fichier CSV.')
      return
    }

    const body = new FormData(e.currentTarget)

    // le CSV remplace l’image
    if (csvFile) {
      body.set('csv', csvFile)
      body.delete('image')
    } else if (file) {
      body.set('image', file)
    }

    if (!body.getAll('strategies[]').length) {
      setError('Choisissez au moins une stratégie.')
      return
    }

    if (contextFile) {
      body.set('context_image', contextFile)
    } else {
      body.delete('context_image')
    }

    setBusy(true)
    setError('')

    try {
      await api('/analyses', {
        method: 'POST',
        body,
      })

      navigate('/historique')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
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
            Analyser un graphique
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Importez votre graphique et configurez les paramètres de votre analyse.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/historique')}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-paper"
        >
          ◷ Historique
        </button>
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
            className="font-bold underline"
          >
            Fermer
          </button>
        </div>
      )}

      <NewsFilter />

      <form
        onSubmit={submit}
        className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]"
      >

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          {/* MAIN IMAGE */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
              <div>
                <h2 className="font-bold text-ink">
                  Graphique principal
                </h2>
                <p className="mt-1 text-xs text-ink/50">
                  Capture d'écran du marché à analyser
                </p>
              </div>

              <span className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600">
                Obligatoire
              </span>
            </div>

            <div className="p-4 sm:p-5">

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  pick(e.dataTransfer.files[0])
                }}
                className={`relative flex min-h-[280px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed p-4 text-center transition sm:min-h-[380px] ${
                  preview
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-slate-300 bg-paper hover:border-ink hover:bg-slate-100'
                }`}
              >

                {preview ? (
                  <div className="flex w-full flex-col items-center gap-3">
                    <img
                      src={preview}
                      alt="Aperçu du graphique importé"
                      className="max-h-[420px] w-full rounded-lg object-contain"
                      onLoad={(e) => {
                        const {
                          naturalWidth: w,
                          naturalHeight: h,
                        } = e.currentTarget

                        setWarning(
                          w < 800 || h < 450
                            ? `Résolution faible (${w} × ${h}) : les prix risquent d’être illisibles.`
                            : ''
                        )
                      }}
                    />

                    <div className="w-full rounded-lg bg-white p-3 text-left shadow-sm">
                      <p className="truncate text-sm font-semibold text-ink">
                        {file?.name}
                      </p>
                      <p className="mt-1 text-xs text-ink/50">
                        {file ? (file.size / (1024 * 1024)).toFixed(2) : 0} Mo
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-3xl text-ink shadow-sm">
                      ↑
                    </div>

                    <h3 className="text-base font-bold text-ink">
                      Importer votre graphique
                    </h3>

                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink/55">
                      Glissez votre capture ici ou cliquez pour parcourir vos fichiers.
                    </p>

                    <span className="mt-5 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">
                      Choisir une image
                    </span>

                    <p className="mt-4 text-xs text-ink/45">
                      PNG, JPG ou WebP · Maximum 10 Mo
                    </p>
                  </>
                )}

                <input
                  type="file"
                  accept={TYPES.join(',')}
                  className="sr-only"
                  onChange={(e) => {
                    pick(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>

              {warning && (
                <div
                  role="status"
                  className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
                >
                  ⚠ {warning}
                </div>
              )}

              {file && (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null)
                    setWarning('')
                    setError('')
                  }}
                  className="mt-3 rounded-lg px-3 py-2 text-xs font-semibold text-bear transition hover:bg-red-50"
                >
                  Supprimer l'image ×
                </button>
              )}
            </div>
          </section>

          {/* CSV OHLC */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-bold text-ink">Données OHLC</h2>
            <p className="mt-1 text-xs text-ink/50">
              Facultatif · CSV exporté de MetaTrader 5. Il remplace l’image et donne des prix exacts.
            </p>
            <input
              type="file"
              accept=".csv"
              aria-label="Fichier CSV"
              onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
              className="mt-3 block w-full text-sm text-ink/70 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </section>

          {/* CONTEXT IMAGE */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper text-xl text-ink">
                ◫
              </div>

              <div>
                <h2 className="font-bold text-ink">
                  Contexte multi-timeframe
                </h2>
                <p className="mt-1 text-xs text-ink/50">
                  Facultatif · Analyse complémentaire
                </p>
              </div>
            </div>

            <label className="block text-sm font-medium text-ink">
              Timeframe du contexte

              <select
                name="context_timeframe"
                className={field}
                defaultValue="H4"
              >
                <option value="H4">H4 · 4 heures</option>
                <option value="H1">H1 · 1 heure</option>
                <option value="M15">M15 · 15 minutes</option>
              </select>
            </label>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-ink">
                Capture du contexte
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-paper p-4 transition hover:border-ink">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-xl">
                  ↑
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {contextFile
                      ? contextFile.name
                      : 'Ajouter une capture'}
                  </span>

                  <span className="mt-1 block text-xs text-ink/50">
                    Même symbole, même moment
                  </span>
                </span>

                <input
                  type="file"
                  name="context_image"
                  accept={TYPES.join(',')}
                  className="sr-only"
                  onChange={(e) => {
                    pickContext(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>

              {contextFile && (
                <button
                  type="button"
                  onClick={() => {
                    setContextFile(null)
                    setError('')
                  }}
                  className="mt-2 text-xs font-semibold text-bear underline"
                >
                  Supprimer la capture de contexte
                </button>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5 lg:sticky lg:top-5">

          {/* MARKET SETTINGS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-5">
              <h2 className="font-bold text-ink">
                Configuration du marché
              </h2>
              <p className="mt-1 text-xs text-ink/50">
                Paramètres du graphique principal
              </p>
            </div>

            <div className="space-y-4">

              <label className="block text-sm font-medium text-ink">
                Symbole

                <select
                  name={symbol === OTHER ? undefined : 'symbol'}
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className={field}
                >
                  {SYMBOLS.map((s) => <option key={s}>{s}</option>)}
                  <option value={OTHER}>Autre symbole…</option>
                </select>
              </label>

              {symbol === OTHER && (
                <input
                  name="symbol"
                  required
                  maxLength={20}
                  pattern="[A-Za-z0-9./_\-]+"
                  aria-label="Autre symbole"
                  className={field}
                  placeholder="Ex : NAS100"
                  autoComplete="off"
                />
              )}

              <label className="block text-sm font-medium text-ink">
                Timeframe principal

                <select
                  name="timeframe"
                  className={field}
                  defaultValue="M15"
                >
                  <option value="H4">H4 · 4 heures</option>
                  <option value="H1">H1 · 1 heure</option>
                  <option value="M15">M15 · 15 minutes</option>
                  <option value="M5">M5 · 5 minutes</option>
                </select>
              </label>
            </div>
          </section>

          {/* STRATEGIES */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-4">
              <h2 className="font-bold text-ink">
                Stratégies d'analyse
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink/50">
                Sélectionnez les modules à afficher dans votre analyse.
              </p>
            </div>

            <div className="space-y-3">
              {STRATEGIES.map((strategy) => (
                <label
                  key={strategy.name}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-slate-400 hover:bg-paper"
                >
                  <input
                    type="checkbox"
                    name="strategies[]"
                    value={strategy.name}
                    defaultChecked
                    className="mt-1 size-4 shrink-0 accent-ink"
                  />

                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper text-lg text-ink">
                    {strategy.icon}
                  </span>

                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      {strategy.name}
                    </span>

                    <span className="mt-1 block text-xs leading-relaxed text-ink/50">
                      {strategy.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-paper p-3">
              <p className="text-xs leading-relaxed text-ink/60">
                Les stratégies sélectionnées déterminent les éléments
                affichés dans le rapport. La décision utilise toujours
                les mêmes règles du moteur.
              </p>
            </div>
          </section>

          {/* SUBMIT */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <button
              type="submit"
              disabled={busy || (!file && !csvFile)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Enregistrement...
                </>
              ) : (
                <>
                  Lancer l'analyse
                  <span className="text-lg">→</span>
                </>
              )}
            </button>

            <p className="mt-3 text-center text-xs leading-relaxed text-ink/50">
              {file || csvFile
                ? 'Vos données sont prêtes à être envoyées.'
                : 'Importez un graphique ou un fichier CSV pour continuer.'}
            </p>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-bold text-amber-800">
                Information importante
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                Les signaux BUY et SELL sont expérimentaux : leurs règles ne se sont pas
                montrées rentables en backtest. La décision reste la vôtre.
              </p>
            </div>
          </section>

        </div>
      </form>
    </div>
  )
}