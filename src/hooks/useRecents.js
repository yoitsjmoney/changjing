import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { subscribeDB, useDB } from './useDB.js'

const MAX = 5

let cached = []
const listeners = new Set()

function emit() {
  listeners.forEach((fn) => fn())
}

function subscribe(listener) {
  listeners.add(listener)
  const unsubscribeDB = subscribeDB(listener)
  return () => {
    listeners.delete(listener)
    unsubscribeDB()
  }
}

export function useRecents() {
  const db = useDB()
  const list = useSyncExternalStore(
    subscribe,
    () => cached,
    () => [],
  )

  const recents = useMemo(() => [...list], [list])

  useEffect(() => {
    let active = true
    async function hydrate() {
      const rows = await db.getRecents()
      if (!active) return
      cached = rows.map((row) => row.situationId)
      emit()
    }
    hydrate()
    return () => {
      active = false
    }
  }, [db])

  const pushRecent = useCallback((situationId) => {
    const prev = cached.filter((id) => id !== situationId)
    cached = [situationId, ...prev].slice(0, MAX)
    emit()
    db.addRecent(situationId)
  }, [db])

  return { recents, pushRecent }
}
