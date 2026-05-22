import { situations } from './content.js'

export const FIXED_TAGS = [
  'question',
  'greeting',
  'polite',
  'cooking',
  'directions',
  'shopping',
  'time',
  'family',
  'weather',
  'transport',
]

export const COMMON_EMOJIS = [
  '🍳', '🛏', '🚿', '🛋', '🌿', '📚', '🍜', '☕', '🥟', '🛒',
  '🥬', '🛍', '💊', '🏦', '🚕', '🚇', '✈️', '🗺️', '🏥', '👋',
  '🤝', '🎨', '💪', '💼', '🏫', '📱', '🛵', '🌤️', '🕐', '🏠',
  '🧑‍🍳', '🍚', '🧋', '🧳', '🏖️', '🎧', '📷', '🧺', '🧼', '🧑‍🏫',
]

export function normalizeSituation(sit) {
  return {
    ...sit,
    label: sit.label || sit.english || sit.chinese,
    english: sit.english || sit.label || '',
  }
}

export async function getAllSituations(db) {
  const custom = await db.getUserSituations()
  return [
    { id: 'general', label: 'General', english: 'General', chinese: '通用', pinyin: 'tōngyòng', emoji: '🧠' },
    ...situations.map(normalizeSituation),
    ...custom.map((sit) => normalizeSituation({ ...sit, isUser: true })),
  ]
}

export async function saveWordWithProgress(db, payload) {
  const id = await db.saveUserWord(payload)
  if (!id) return null
  await db.setProgress(id, { bucket: 0, updatedAt: new Date().toISOString() })
  return id
}

/**
 * Save a Gemini-generated pack as a user situation + library items.
 * @returns {Promise<string>} situation id
 */
export async function saveSituationPack(db, pack, { folderId = null } = {}) {
  const situationId = `custom-${Date.now()}`
  const { situation, vocab = [], phrases = [] } = pack

  await db.saveUserSituation({
    id: situationId,
    emoji: situation.emoji || '📚',
    label: situation.label,
    english: situation.label,
    chinese: situation.chinese,
    pinyin: situation.pinyin || '',
    folderId: folderId || null,
    createdAt: new Date().toISOString(),
  })

  for (const word of vocab) {
    if (!word.chinese) continue
    await saveWordWithProgress(db, {
      chinese: word.chinese,
      pinyin: word.pinyin,
      english: word.english,
      type: word.type || 'other',
      hskEstimate: word.hsk ?? null,
      example: word.example || null,
      source: 'generated',
      primarySituationId: situationId,
      situationIds: [situationId],
      tags: word.tags || [],
    })
  }

  for (const phrase of phrases) {
    if (!phrase.chinese) continue
    await db.saveUserPhrase({
      chinese: phrase.chinese,
      pinyin: phrase.pinyin,
      english: phrase.english,
      hsk: phrase.hsk ?? null,
      tags: phrase.tags || [],
      source: 'generated',
      primarySituationId: situationId,
      situationIds: [situationId],
    })
  }

  return situationId
}

