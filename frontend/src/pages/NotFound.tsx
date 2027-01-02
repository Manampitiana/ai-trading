import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
        <p className="text-6xl font-bold text-bull">404</p>
        <h1 className="mt-3 text-xl font-bold text-ink">Page introuvable</h1>
        <p className="mt-2 text-sm text-ink/60">Cette adresse n’existe pas ou a été déplacée.</p>
        <Link to="/" className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
          Retour au tableau de bord
        </Link>
      </div>
    </main>
  )
}