import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { subscribeDB, useDB } from './useDB.js'

const DEFAULTS = {
  hskLevel: null,
  personality: 'Friendly tutor',
  correctionMode: 'Gently',
  conversationFocus: 'Free chat',
  englishRatio: 'Help on request',
  responseLength: 'Short',
  showVocabImages: true,
  vocabSortModes: {},
  vocabOrders: {},
  phraseSortModes: {},
  phraseOrders: {},
  situationSortMode: 'manual',
  situationOrder: [],
  pinyinTypeWordCount: 5,
  themeMode: 'system',
  accentColor: 'coral',
}

let cached = { ...DEFAULTS }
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

function getSnapshot() {
  return cached
}

function getServerSnapshot() {
  return { ...DEFAULTS }
}

export function useSettings() {
  const db = useDB()
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const settings = useMemo(() => ({ ...snapshot }), [snapshot])

  useEffect(() => {
    let active = true
    async function hydrate() {
      const stored = await db.getAllSettings()
      if (!active) return
      cached = { ...DEFAULTS, ...stored }
      emit()
    }
    hydrate()
    return () => {
      active = false
    }
  }, [db])

  const updateSettings = useCallback((partial) => {
    cached = { ...cached, ...partial }
    emit()
    Object.entries(partial).forEach(([key, value]) => {
      db.setSetting(key, value)
    })
  }, [db])

  const resetSettings = useCallback(() => {
    cached = { ...DEFAULTS }
    emit()
    Object.entries(DEFAULTS).forEach(([key, value]) => {
      db.setSetting(key, value)
    })
  }, [db])

  return { settings, updateSettings, resetSettings, defaults: DEFAULTS }
}
