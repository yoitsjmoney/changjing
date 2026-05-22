/**
 * Merge builtin situation vocab with user overlays (same rules as Situation page).
 */
export function mergeSituationVocab(situationId, vocabAll, userWords, hskFilter = null) {
  const inSituation = (w) =>
    w.primarySituationId === situationId ||
    (Array.isArray(w.situationIds) && w.situationIds.includes(situationId))

  const usersHere = userWords.filter(inSituation)
  const overlay = new Map()

  for (const w of usersHere) {
    const builtin = vocabAll.find((v) => v.id === w.wordId || v.id === w.id)
    if (builtin) overlay.set(builtin.id, w)
  }

  const fromBuiltin = vocabAll.map((v) => {
    const w = overlay.get(v.id)
    if (!w) return v
    return {
      ...v,
      ...w,
      id: v.id,
      hsk: w.hskEstimate ?? v.hsk,
      type: w.type || v.type || 'other',
      mine: true,
      example: w.example ?? v.example,
      note: w.note ?? v.note,
    }
  })

  const overlaysBuiltin = (w) =>
    vocabAll.some((v) => v.id === w.wordId || v.id === w.id)

  const standalone = usersHere
    .filter((w) => !overlaysBuiltin(w))
    .map((w) => ({
      ...w,
      id: w.id,
      hsk: w.hskEstimate ?? null,
      type: w.type || 'other',
      mine: true,
      example: w.example || null,
    }))

  const merged = [...fromBuiltin, ...standalone]
  if (hskFilter == null) return merged
  return merged.filter((v) => v.hsk === hskFilter)
}
