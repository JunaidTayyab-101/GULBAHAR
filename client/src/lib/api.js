// Fetch wrapper for the optional backend API (VITE_API_URL).
// When unset, callers fall back to demo data — see DataContext.
const BASE = import.meta.env.VITE_API_URL || ''

export const hasApi = Boolean(BASE)

export async function apiFetch(path, options = {}) {
  if (!BASE) throw new Error('VITE_API_URL is not configured (demo mode)')
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  })
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text().catch(() => res.statusText)}`)
  return res.json()
}

export const api = {
  products: () => apiFetch('/api/products'),
  placeOrder: (order) => apiFetch('/api/orders', { method: 'POST', body: JSON.stringify(order) })
}
