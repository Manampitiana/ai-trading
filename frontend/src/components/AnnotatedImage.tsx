import { useEffect, useState } from 'react'
import { getToken } from '../api'

export default function AnnotatedImage({ id, context }: { id: string; context?: string }) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let objectUrl = ''
    let cancelled = false
    setError('')
    fetch(`/api/analyses/${id}/annotated-image${context ? '?type=context' : ''}`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then((res) => (res.ok ? res.blob() : Promise.reject()))
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => setError('Image annotée indisponible.'))
    return () => {
      cancelled = true
      setUrl('')
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [open, id, context])

  return (
    <div className="w-full">
      <button type="button" onClick={() => setOpen(!open)} className="py-2 text-sm underline">
        {open ? 'Masquer' : 'Voir'} l’image annotée{context ? ` du contexte ${context}` : ''}
      </button>
      {error && <p role="alert" className="text-sm text-bear">{error}</p>}
      {open && url && (
        <div className="overflow-x-auto">
          <a href={url} download={`analyse-${id}${context ? `-${context}` : ''}.png`} className="text-sm underline">Télécharger</a>
          <img src={url} alt="Graphique annoté : swings, BOS, CHoCH et FVG" className="mt-2 w-full min-w-[40rem]" />
        </div>
      )}
    </div>
  )
}