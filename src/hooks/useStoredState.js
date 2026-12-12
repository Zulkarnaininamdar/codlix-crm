import { useEffect, useState } from 'react'

/**
 * useState that is kept in localStorage, so a page's filters survive opening a record and coming
 * back, a reload, or a new tab. Stored values are merged over the initial value, so a field added
 * later still gets its default.
 */
export function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    if (!key) return initial
    try {
      const raw = localStorage.getItem(key)
      if (raw == null) return initial
      const saved = JSON.parse(raw)
      const isObject = initial && typeof initial === 'object' && !Array.isArray(initial)
      return isObject ? { ...initial, ...saved } : saved
    } catch {
      return initial
    }
  })

  useEffect(() => {
    if (!key) return
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full or blocked: the state still works, it just isn't remembered.
    }
  }, [key, value])

  return [value, setValue]
}
