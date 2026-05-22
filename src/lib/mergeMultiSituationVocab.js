import { getVocabForSituation } from './content.js'
import { mergeSituationVocab } from './mergeSituationVocab.js'

/**
 * Merge vocab across situations; dedupe by word id (first occurrence wins).
 * @param {string[]} situationIds
 */
export function mergeMultiSituationVocab(situationIds, userWords, hskFilter = null) {
  const seen = new Set()
  const merged = []

  for (const situationId of situationIds) {
    const vocabAll = getVocabForSituation(situationId)
    const items = mergeSituationVocab(situationId, vocabAll, userWords, hskFilter)
    for (const item of items) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      merged.push(item)
    }
  }

  return merged
}
