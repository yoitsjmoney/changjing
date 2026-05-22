const MAX_BUCKET = 3

/** @param {import('../hooks/useDB.js').useDB extends () => infer DB ? DB : never} db */
export async function recordReview(db, wordId, outcome) {
  const prev = (await db.getProgress(wordId)) || { bucket: 0 }
  const current = prev.bucket ?? 0
  const bucket =
    outcome === 'got'
      ? Math.min(MAX_BUCKET, current + 1)
      : Math.max(0, current - 1)
  await db.setProgress(wordId, {
    bucket,
    updatedAt: new Date().toISOString(),
    lastOutcome: outcome,
  })
  return bucket
}

export function bucketLabel(bucket) {
  if (bucket >= 3) return 'Solid'
  if (bucket >= 2) return 'Good'
  if (bucket >= 1) return 'Learning'
  return 'New'
}
