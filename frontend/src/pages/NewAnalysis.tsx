import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'

const MAX_SIZE = 10 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']
const STRATEGIES = ['Structure (BOS / CHoCH)', 'Smart Money Concepts', 'Price Action', 'Fibonacci']
const field = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-base'

export default function NewAnalysis() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')

  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file) return setError('Choisissez une image.')
    const body = new FormData(e.currentTarget)
    body.set('image', file)
    if (!body.has('strategies[]')) return setError('Choisissez au moins une stratégie.')
    setBusy(true)
    setError('')
    try {
      await api('/analyses', { method: 'POST', body })
      navigate('/historique')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!file) return setPreview('')
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(f?: File) {
    if (!f) return
    setWarning('')
    if (!TYPES.includes(f.type)) return setError('Format refusé. Choisissez une image PNG, JPG ou WebP.')
    if (f.size > MAX_SIZE) return setError('Image trop lourde. La limite est de 10 Mo.')
    setError('')
    setFile(f)
  }

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Analyser un graphique</h1>
      <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
            className="flex min-h-64 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-400 bg-white p-4 text-center focus-within:outline-2"
          >
            {preview ? (
              <img
                src={preview}
                alt="Aperçu du graphique importé"
                className="max-h-[28rem] w-full object-contain"
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget
                  setWarning(w < 800 || h < 450 ? `Résolution faible (${w} × ${h}) : les prix risquent d’être illisibles.` : '')
                }}
              />
            ) : (
              <span>Touchez pour choisir une image, ou glissez-la ici.<br />PNG, JPG ou WebP, 10 Mo maximum.</span>
            )}
            <input type="file" accept={TYPES.join(',')} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {error && <p role="alert" className="mt-2 text-bear">{error}</p>}
          {warning && <p role="status" className="mt-2 text-wait">{warning}</p>}
          {file && <button type="button" onClick={() => { setFile(null); setWarning('') }} className="mt-2 py-2 underline">Supprimer l’image</button>}
        </div>

        <div className="space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 lg:self-start">
          <div className="grid grid-cols-2 gap-3">
          <label className="block">Symbole
            <input name="symbol" required maxLength={20} className={field} placeholder="EURUSD" />
          </label>
          <label className="block">Timeframe
            <select name="timeframe" className={field} defaultValue="M15">
              {['H4', 'H1', 'M15', 'M5'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          </div>
          <fieldset className="rounded-md border border-slate-300 p-3">
            <legend className="px-1">Contexte (facultatif)</legend>
            <label className="block">Timeframe du contexte
              <select name="context_timeframe" className={field}>
                <option>H4</option>
                <option>H1</option>
                <option>M15</option>
              </select>
            </label>
            <label className="mt-3 block">Capture du même symbole, prise au même moment
              <input name="context_image" type="file" accept={TYPES.join(',')} className="mt-2 block w-full text-sm text-ink/70 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-medium file:text-white" />
            </label>
          </fieldset>
          <fieldset>
            <legend className="font-medium">Stratégies</legend>
            <p className="text-xs text-ink/60">Choisissent ce qui est affiché. La décision utilise toujours les mêmes règles.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-1">
            {STRATEGIES.map((s) => (
              <label key={s} className="flex items-center gap-3 py-2">
                <input type="checkbox" name="strategies[]" value={s} defaultChecked className="size-5 accent-ink" /> {s}
              </label>
            ))}
            </div>
          </fieldset>
          <button disabled={busy || !file} className="w-full rounded-md bg-ink px-5 py-3 font-medium text-white disabled:opacity-50">
            {busy ? 'Enregistrement…' : 'Enregistrer l’analyse'}
          </button>
          <p className="text-sm text-ink/70">Le moteur d’analyse n’est pas encore connecté : aucune décision n’est produite.</p>
        </div>
      </form>
    </>
  )
}