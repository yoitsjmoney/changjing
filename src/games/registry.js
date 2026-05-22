import PhotoHuntGame from './PhotoHuntGame.jsx'
import PhotoQuizGame from './PhotoQuizGame.jsx'
import PinyinTypeGame from './PinyinTypeGame.jsx'
import { scopeToQueryString } from '../lib/gameScope.js'

/** @typedef {'situation' | 'global'} GameScope */

/** Tags for filtering the hub; extend as you add non-photo games. */
export const GAME_TAGS = {
  PHOTO: 'photo',
  VOCAB: 'vocab',
  PHRASE: 'phrase',
  STORY: 'story',
  TYPING: 'typing',
}

/**
 * Central registry for mini-games. Add new entries here and implement Play.
 *
 * @type {Array<{
 *   id: string,
 *   title: string,
 *   description: string,
 *   tags: string[],
 *   scope: GameScope,
 *   variants?: Array<{ id: string, title: string, description: string }>,
 *   wordCount?: { settingKey: string, default: number, min: number, max: number },
 *   Play: import('react').ComponentType<{
 *     scope: import('../lib/gameScope.js').GameScope,
 *     variantId?: string,
 *     wordCount?: number,
 *   }>,
 * }>}
 */
export const games = [
  {
    id: 'photo-hunt',
    title: 'Photo hunt',
    description: 'Photograph words you have not captured yet.',
    tags: [GAME_TAGS.PHOTO, GAME_TAGS.VOCAB],
    scope: 'situation',
    Play: PhotoHuntGame,
  },
  {
    id: 'photo-quiz',
    title: 'Photo quiz',
    description: 'Review words using only photos you have taken.',
    tags: [GAME_TAGS.PHOTO, GAME_TAGS.VOCAB],
    scope: 'situation',
    variants: [
      {
        id: 'photo-to-word',
        title: 'Photo → word',
        description: 'See your photo and recall the Chinese, pinyin, and meaning.',
      },
      {
        id: 'word-to-photo',
        title: 'Word → photo',
        description: 'See the word first, then check whether you remembered your photo.',
      },
    ],
    Play: PhotoQuizGame,
  },
  {
    id: 'pinyin-type',
    title: 'Type pinyin',
    description: 'See Chinese, type the pinyin. Use “I don’t know” to see the answer.',
    tags: [GAME_TAGS.VOCAB, GAME_TAGS.TYPING],
    scope: 'situation',
    wordCount: {
      settingKey: 'pinyinTypeWordCount',
      default: 5,
      min: 1,
      max: 30,
    },
    Play: PinyinTypeGame,
  },
]

export function getGame(gameId) {
  return games.find((g) => g.id === gameId) ?? null
}

export function getSituationGames() {
  return games.filter((g) => g.scope === 'situation')
}

export function gameSetupPath(gameId, variantId) {
  if (variantId) return `/games/${gameId}/${variantId}`
  return `/games/${gameId}`
}

/** @param {import('../lib/gameScope.js').GameScope} scope */
export function gamePlayPath(gameId, scope, variantId, { wordCount } = {}) {
  const params = new URLSearchParams(scopeToQueryString(scope))
  if (wordCount != null) params.set('count', String(wordCount))
  const q = params.toString()
  if (variantId) return `/games/${gameId}/${variantId}/play?${q}`
  return `/games/${gameId}/play?${q}`
}

/** Preset situation(s) when opening setup from a scene page. */
export function gameSetupPathWithPreset(gameId, situationIds, variantId) {
  const base = gameSetupPath(gameId, variantId)
  if (!situationIds?.length) return base
  const list = Array.isArray(situationIds) ? situationIds : [situationIds]
  return `${base}?situations=${list.join(',')}`
}
