export const getToken = () => localStorage.getItem('token')

export async function api(path: string, options: RequestInit = {}) {
  const token = getToken()
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  })
  if (res.status === 401) {
    localStorage.removeItem('token')
    if (location.pathname !== '/connexion') location.assign('/connexion')
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(
      res.status === 429 ? 'Trop de tentatives. Réessayez dans une minute.' : data?.message ?? 'Serveur indisponible.',
    )
  }
  return data
}