import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { subscribeDB, useDB } from './useDB.js'

let cached = { vocab: [], phrases: [] }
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

function buildId(type, situationId, itemId) {
  return `${type}-${situationId}-${itemId}`
}

function toSnapshot(rows) {
  const next = { vocab: [], phrases: [] }
  for (const row of rows) {
    if (!row || typeof row.itemId !== 'string' || typeof row.situationId !== 'string') continue
    if (row.type === 'phrase') next.phrases.push({ situationId: row.situationId, itemId: row.itemId })
    else next.vocab.push({ situationId: row.situationId, itemId: row.itemId })
  }
  return next
}

export function useFavourites() {
  const db = useDB()
  const snapshot = useSyncExternalStore(
    subscribe,
    () => cached,
    () => ({ vocab: [], phrases: [] }),
  )

  const favourites = useMemo(
    () => ({
      vocab: [...snapshot.vocab],
      phrases: [...snapshot.phrases],
    }),
    [snapshot],
  )

  useEffect(() => {
    let active = true
    async function hydrate() {
      const rows = await db.getFavourites()
      if (!active) return
      cached = toSnapshot(rows)
      emit()
    }
    hydrate()
    return () => {
      active = false
    }
  }, [db])

  const persist = useCallback(async (next, dbOp) => {
    cached = next
    emit()
    if (dbOp) await dbOp()
  }, [])

  const isVocabFavourite = useCallback(
    (situationId, itemId) =>
      favourites.vocab.some(
        (e) => e.situationId === situationId && e.itemId === itemId,
      ),
    [favourites.vocab],
  )

  const isPhraseFavourite = useCallback(
    (situationId, itemId) =>
      favourites.phrases.some(
        (e) => e.situationId === situationId && e.itemId === itemId,
      ),
    [favourites.phrases],
  )

  const toggleVocab = useCallback(
    (situationId, itemId) => {
      const cur = { ...cached, vocab: [...cached.vocab], phrases: [...cached.phrases] }
      const exists = cur.vocab.some(
        (e) => e.situationId === situationId && e.itemId === itemId,
      )
      cur.vocab = exists
        ? cur.vocab.filter(
            (e) => !(e.situationId === situationId && e.itemId === itemId),
          )
        : [...cur.vocab, { situationId, itemId }]
      const id = buildId('vocab', situationId, itemId)
      persist(
        cur,
        exists
          ? () => db.removeFavourite(id)
          : () =>
              db.addFavourite({
                id,
                type: 'vocab',
                itemId,
                situationId,
              }),
      )
      return !exists
    },
    [db, persist],
  )

  const togglePhrase = useCallback(
    (situationId, itemId) => {
      const cur = { ...cached, vocab: [...cached.vocab], phrases: [...cached.phrases] }
      const exists = cur.phrases.some(
        (e) => e.situationId === situationId && e.itemId === itemId,
      )
      cur.phrases = exists
        ? cur.phrases.filter(
            (e) => !(e.situationId === situationId && e.itemId === itemId),
          )
        : [...cur.phrases, { situationId, itemId }]
      const id = buildId('phrase', situationId, itemId)
      persist(
        cur,
        exists
          ? () => db.removeFavourite(id)
          : () =>
              db.addFavourite({
                id,
                type: 'phrase',
                itemId,
                situationId,
              }),
      )
      return !exists
    },
    [db, persist],
  )

  return {
    favourites,
    isVocabFavourite,
    isPhraseFavourite,
    toggleVocab,
    togglePhrase,
  }
}
