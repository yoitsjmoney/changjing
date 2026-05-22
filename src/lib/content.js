import situationsData from '../data/situations.json'

const vocabModules = import.meta.glob('../data/vocab/*.json', { eager: true })
const phraseModules = import.meta.glob('../data/phrases/*.json', { eager: true })

function mapBySituation(modules) {
  const out = {}
  for (const [filePath, mod] of Object.entries(modules)) {
    const m = filePath.match(/\/([^/]+)\.json$/)
    const id = m?.[1]
    if (!id) continue
    const data = mod?.default ?? mod
    out[id] = Array.isArray(data) ? data : []
  }
  return out
}

export const situations = situationsData

export const vocabBySituation = mapBySituation(vocabModules)

export const phrasesBySituation = mapBySituation(phraseModules)

export function getSituation(id) {
  return situations.find((s) => s.id === id) ?? null
}

export function getVocabForSituation(id) {
  return vocabBySituation[id] ?? []
}

export function getPhrasesForSituation(id) {
  return phrasesBySituation[id] ?? []
}

export function wordCountForSituation(id) {
  return getVocabForSituation(id).length
}

function normalizeQuery(query) {
  return (query || '').trim().toLowerCase()
}

function itemMatchesQuery(item, query) {
  if (!query) return false
  const hay = `${item.chinese || ''} ${item.pinyin || ''} ${item.english || ''} ${item.id || ''}`
    .toLowerCase()
  return hay.includes(query)
}

function userWordInSituation(word, situationId) {
  return (
    word.primarySituationId === situationId ||
    (Array.isArray(word.situationIds) && word.situationIds.includes(situationId))
  )
}

function userPhraseInSituation(phrase, situationId) {
  return (
    phrase.primarySituationId === situationId ||
    (Array.isArray(phrase.situationIds) && phrase.situationIds.includes(situationId))
  )
}

/** True if any builtin or user vocab/phrase in this situation matches the query. */
export function situationHasContentMatch(
  situationId,
  query,
  { userWords = [], userPhrases = [] } = {},
) {
  const q = normalizeQuery(query)
  if (!q) return false

  const vocab = [
    ...(vocabBySituation[situationId] || []),
    ...userWords.filter((w) => userWordInSituation(w, situationId)),
  ]
  if (vocab.some((item) => itemMatchesQuery(item, q))) return true

  const phrases = [
    ...(phrasesBySituation[situationId] || []),
    ...userPhrases.filter((p) => userPhraseInSituation(p, situationId)),
  ]
  return phrases.some((item) => itemMatchesQuery(item, q))
}

const SEARCH_RESULT_LIMIT = 30

/**
 * Search all builtin and user vocab/phrases. Returns hits with situationId for linking.
 */
export function searchVocabAndPhrases(
  query,
  { userWords = [], userPhrases = [] } = {},
) {
  const q = normalizeQuery(query)
  if (!q) return { vocab: [], phrases: [] }

  const vocab = []
  const phrases = []
  const seenVocab = new Set()
  const seenPhrases = new Set()

  for (const situationId of Object.keys(vocabBySituation)) {
    for (const item of vocabBySituation[situationId]) {
      if (!itemMatchesQuery(item, q)) continue
      const key = `v-${situationId}-${item.id}`
      if (seenVocab.has(key)) continue
      seenVocab.add(key)
      vocab.push({ item, situationId, mine: false })
      if (vocab.length >= SEARCH_RESULT_LIMIT) break
    }
    if (vocab.length >= SEARCH_RESULT_LIMIT) break
  }

  for (const situationId of Object.keys(phrasesBySituation)) {
    for (const item of phrasesBySituation[situationId]) {
      if (!itemMatchesQuery(item, q)) continue
      const key = `p-${situationId}-${item.id}`
      if (seenPhrases.has(key)) continue
      seenPhrases.add(key)
      phrases.push({ item, situationId, mine: false })
      if (phrases.length >= SEARCH_RESULT_LIMIT) break
    }
    if (phrases.length >= SEARCH_RESULT_LIMIT) break
  }

  for (const word of userWords) {
    if (!itemMatchesQuery(word, q)) continue
    const situationId = word.primarySituationId || word.situationIds?.[0] || 'general'
    const key = `uw-${word.id}`
    if (seenVocab.has(key)) continue
    seenVocab.add(key)
    vocab.push({ item: word, situationId, mine: true })
    if (vocab.length >= SEARCH_RESULT_LIMIT) break
  }

  for (const phrase of userPhrases) {
    if (!itemMatchesQuery(phrase, q)) continue
    const situationId = phrase.primarySituationId || phrase.situationIds?.[0] || 'general'
    const key = `up-${phrase.id}`
    if (seenPhrases.has(key)) continue
    seenPhrases.add(key)
    phrases.push({ item: phrase, situationId, mine: true })
    if (phrases.length >= SEARCH_RESULT_LIMIT) break
  }

  return { vocab, phrases }
}
