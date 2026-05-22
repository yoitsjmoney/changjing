/** @param {import('../hooks/useDB.js').useDB extends () => infer DB ? DB : never} db */
export async function hasUserPhoto(db, wordId) {
  const row = await db.getPhoto(`photo-${wordId}`)
  return Boolean(row?.blob)
}

/** Build Set of wordIds that have a user photo blob. */
export function photoWordIdSet(photoRows) {
  const set = new Set()
  for (const row of photoRows || []) {
    if (row?.wordId) set.add(row.wordId)
  }
  return set
}

export function shuffle(array) {
  const out = [...array]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const PHOTO_HUNT_BATCH = 3
