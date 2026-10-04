const TOKEN_KEY = 'codlix-token'

// Local dev uses the Vite proxy (relative /api). Deployments use VITE_API_URL, with the Render backend as the fallback
// so a missing build variable cannot send requests to the static host.
const DEPLOYED_API = 'https://codlix-backend.onrender.com'
const isLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
const API_BASE = (import.meta.env.VITE_API_URL || (isLocal ? '' : DEPLOYED_API)).replace(/\/$/, '')

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)
}

// remember: true keeps the login across browser restarts (localStorage);
// false keeps it only for this browser tab (sessionStorage).
export function setToken(token, { remember = true } = {}) {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  if (!token) return
  ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const message = typeof data?.detail === 'string' ? data.detail : 'Something went wrong.'
    throw new ApiError(message, res.status)
  }
  return data
}
