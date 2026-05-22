import { useCallback, useEffect, useMemo, useState } from 'react'
import { mergeMultiSituationVocab } from '../lib/mergeMultiSituationVocab.js'
import { getAllSituations } from '../lib/userContent.js'
import { subscribeDB, useDB } from './useDB.js'

/**
 * @param {import('../lib/gameScope.js').GameScope | null} scope
 */
export function useGameVocab(scope, hskFilter = null) {
  const db = useDB()
  const [userWords, setUserWords] = useState([])
  const [allSituationIds, setAllSituationIds] = useState([])

  const reload = useCallback(async () => {
    const [words, sits] = await Promise.all([db.getUserWords(), getAllSituations(db)])
    setUserWords(words)
    setAllSituationIds(sits.map((s) => s.id))
  }, [db])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [words, sits] = await Promise.all([db.getUserWords(), getAllSituations(db)])
      if (cancelled) return
      setUserWords(words)
      setAllSituationIds(sits.map((s) => s.id))
    })()
    const unsub = subscribeDB(reload)
    return () => {
      cancelled = true
      unsub()
    }
  }, [db, reload])

  const situationIds = useMemo(() => {
    if (!scope) return []
    if (scope.type === 'all') return allSituationIds
    return scope.situationIds
  }, [scope, allSituationIds])

  const vocab = useMemo(
    () => mergeMultiSituationVocab(situationIds, userWords, hskFilter),
    [situationIds, userWords, hskFilter],
  )

  return { vocab, userWords, situationIds, reload }
}
