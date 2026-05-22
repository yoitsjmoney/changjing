import { useCallback, useEffect, useMemo, useState } from 'react'
import { getVocabForSituation } from '../lib/content.js'
import { mergeSituationVocab } from '../lib/mergeSituationVocab.js'
import { subscribeDB, useDB } from './useDB.js'

export function useSituationVocab(situationId, hskFilter = null) {
  const db = useDB()
  const [userWords, setUserWords] = useState([])
  const vocabAll = useMemo(
    () => (situationId ? getVocabForSituation(situationId) : []),
    [situationId],
  )

  const reload = useCallback(async () => {
    const words = await db.getUserWords()
    setUserWords(words)
  }, [db])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const words = await db.getUserWords()
      if (!cancelled) setUserWords(words)
    })()
    const unsub = subscribeDB(() => {
      reload()
    })
    return () => {
      cancelled = true
      unsub()
    }
  }, [db, reload])

  const vocab = useMemo(
    () => mergeSituationVocab(situationId, vocabAll, userWords, hskFilter),
    [situationId, vocabAll, userWords, hskFilter],
  )

  return { vocab, vocabAll, userWords, reload }
}
