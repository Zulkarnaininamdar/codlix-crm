import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, ApiError, getToken, pingServer, setToken } from '../api/client.js'

const AuthContext = createContext(null)

const KEEP_AWAKE_EVERY_MS = 10 * 60 * 1000
const IDLE_AFTER_MS = 60 * 60 * 1000

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [executives, setExecutives] = useState([])

  const loadExecutives = useCallback(async () => {
    try {
      setExecutives(await api('/executives'))
    } catch {
      setExecutives([])
    }
  }, [])

  useEffect(() => {
    if (!getToken()) {
      setAuthLoading(false)
      return
    }
    api('/auth/me')
      .then(setUser)
      .catch((err) => {
        // Only a real "not signed in" ends the session; an unreachable server must not.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setToken(null)
      })
      .finally(() => setAuthLoading(false))
  }, [])

  useEffect(() => {
    if (user?.role === 'sales-manager') loadExecutives()
    else setExecutives([])
  }, [user, loadExecutives])

  // The host stops the server after 15 quiet minutes, so keep it up while someone is working here.
  useEffect(() => {
    if (!user) return
    let lastUsed = Date.now()
    const touch = () => { lastUsed = Date.now() }
    const events = ['pointerdown', 'keydown', 'scroll']
    events.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }))
    const timer = setInterval(() => {
      if (Date.now() - lastUsed < IDLE_AFTER_MS) pingServer().catch(() => {})
    }, KEEP_AWAKE_EVERY_MS)
    return () => {
      clearInterval(timer)
      events.forEach((name) => window.removeEventListener(name, touch, { capture: true }))
    }
  }, [user])

  async function login(username, password, remember = false) {
    try {
      const data = await api('/auth/login', { method: 'POST', body: { username, password } })
      setToken(data.token, { remember })
      setUser(data.user)
      return { ok: true, user: data.user }
    } catch (err) {
      if (err instanceof ApiError) return { ok: false, error: err.message }
      return { ok: false, unreachable: true, error: 'The server is asleep or could not be reached.' }
    }
  }

  function logout() {
    api('/auth/logout', { method: 'POST' }).catch(() => {})
    setToken(null)
    setUser(null)
  }

  async function addExecutive(payload) {
    const created = await api('/executives', { method: 'POST', body: payload })
    await loadExecutives()
    return created
  }

  async function setExecutiveActive(username, active) {
    await api(`/executives/${encodeURIComponent(username)}`, { method: 'PATCH', body: { active } })
    await loadExecutives()
  }

  async function updateExecutive(username, patch) {
    const updated = await api(`/executives/${encodeURIComponent(username)}`, { method: 'PATCH', body: patch })
    await loadExecutives()
    return updated
  }

  async function deleteExecutive(username) {
    await api(`/executives/${encodeURIComponent(username)}`, { method: 'DELETE' })
    await loadExecutives()
  }

  return (
    <AuthContext.Provider
      value={{ user, authLoading, login, logout, executives, addExecutive, setExecutiveActive, updateExecutive, deleteExecutive }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
