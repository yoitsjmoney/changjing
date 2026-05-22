import { getSituation, situations } from './content.js'

/** @typedef {{ type: 'all' }} GameScopeAll */
/** @typedef {{ type: 'situations', situationIds: string[] }} GameScopePick */
/** @typedef {GameScopeAll | GameScopePick} GameScope */

export function encodeScopeSearchParams(scope) {
  if (scope.type === 'all') return { scope: 'all' }
  return { situations: scope.situationIds.join(',') }
}

/** @param {URLSearchParams} params */
export function parseScopeFromSearchParams(params) {
  if (params.get('scope') === 'all') return { type: 'all' }
  const raw = params.get('situations')?.trim()
  if (!raw) return null
  const situationIds = raw.split(',').map((s) => s.trim()).filter(Boolean)
  if (!situationIds.length) return null
  return { type: 'situations', situationIds }
}

export function scopeToQueryString(scope) {
  const p = new URLSearchParams(encodeScopeSearchParams(scope))
  return p.toString()
}

/** @param {GameScope} scope */
export function formatScopeLabel(scope, extraSituations = []) {
  if (scope.type === 'all') return 'All situations'

  const names = scope.situationIds.map((id) => {
    const meta =
      getSituation(id) ||
      extraSituations.find((s) => s.id === id)
    return meta?.chinese || meta?.label || id
  })

  if (names.length === 0) return 'No situations'
  if (names.length <= 3) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`
}

export function builtinSituationIds() {
  return situations.map((s) => s.id)
}
