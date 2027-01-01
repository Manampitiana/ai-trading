
import { useEffect, useState } from 'react'
import { getToken } from '../api'

type Props = {
  id: string
  context?: string
}

export default function AnnotatedImage({ id, context }: Props) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!open) return

    const controller = new AbortController()
    let objectUrl = ''

    async function loadImage() {
      setLoading(true)
      setError('')
      setUrl('')

      try {
        const token = getToken()

        const response = await fetch(
          `/api/analyses/${id}/annotated-image${
            context ? '?type=context' : ''
          }`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'image/*',
            },
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'Aucune image annotée disponible.'
              : `Impossible de charger l’image (${response.status}).`
          )
        }

        const contentType = response.headers.get('content-type') ?? ''

        if (!contentType.startsWith('image/')) {
          throw new Error('Le serveur n’a pas retourné une image valide.')
        }

        const blob = await response.blob()

        if (!blob.size) {
          throw new Error('L’image retournée est vide.')
        }

        if (controller.signal.aborted) return

        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      } catch (err) {
        if (controller.signal.aborted) return

        setError(
          err instanceof Error
            ? err.message
            : 'Image annotée indisponible.'
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadImage()

    return () => {
      controller.abort()

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [open, id, context, retry])

  function close() {
    setExpanded(false)
    setOpen(false)
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ink transition hover:bg-paper"
      >
        {open ? 'Masquer' : 'Voir'} l’image annotée
        {context ? ` du contexte ${context}` : ''}
        <span aria-hidden="true">{open ? '↑' : '↓'}</span>
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">

          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-ink" />
              <p className="text-sm text-ink/60">
                Chargement du graphique annoté...
              </p>
            </div>
          )}

          {error && !loading && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <p className="text-sm text-red-700">{error}</p>

              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-700 shadow-sm hover:bg-red-100"
              >
                Réessayer
              </button>
            </div>
          )}

          {url && !loading && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-ink/50">
                  Graphique avec annotations techniques
                </p>

                <a
                  href={url}
                  download={`analyse-${id}${context ? `-${context}` : ''}.png`}
                  className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                >
                  Télécharger l’image
                </a>
              </div>

              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Agrandir le graphique annoté"
                className="block w-full overflow-hidden rounded-lg border border-slate-200 bg-paper"
              >
                <img
                  src={url}
                  alt="Graphique annoté : structure, swings, BOS, CHoCH et autres éléments détectés"
                  className="h-auto max-h-[600px] w-full object-contain"
                />
                <span className="block border-t border-slate-200 bg-white py-2 text-xs text-ink/60">
                  Cliquer pour agrandir
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {expanded && url && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Graphique annoté en grand format"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setExpanded(false)
            }
          }}
        >
          <div className="relative flex max-h-full w-full max-w-7xl flex-col items-center">
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="mb-3 self-end rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              Fermer ✕
            </button>

            <img
              src={url}
              alt="Graphique annoté en grand format"
              className="max-h-[85vh] max-w-full rounded-lg bg-white object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}
