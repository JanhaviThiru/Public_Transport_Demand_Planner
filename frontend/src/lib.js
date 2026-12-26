export const COL = ['#5b8def', '#1f9d57', '#e8961e', '#d6362f']
export const LV = ['Low', 'Medium', 'High', 'Very high']
export const ACT = ['Normal or low service', 'Normal service', 'Increase service frequency', 'Consider additional service']
export const DATASET_URL = 'https://github.com/Vonter/bmrcl-ridership-hourly'

export const fmt = (n) => Math.round(n).toLocaleString('en-IN')
export const pad = (h) => String(h).padStart(2, '0')

export async function api(path, query = {}) {
  const base = import.meta.env.VITE_API_BASE_URL || ''
  const r = await fetch(`${base}/api/${path}?${new URLSearchParams(query)}`, {
    headers: { Accept: 'application/json' },
  })
  const text = await r.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    throw new Error(`The ${path} service returned an invalid response.`)
  }
  if (!r.ok) throw new Error(body?.error || `Request failed (${r.status}).`)
  return body
}
