function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function dataUrlToBlob(dataUrl) {
  const [header, payload] = dataUrl.split(',')
  const mimeMatch = /data:(.*?);base64/.exec(header || '')
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream'
  const binary = atob(payload || '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mimeType })
}

function validatePayload(payload) {
  const keys = [
    'settings',
    'recents',
    'favourites',
    'vocabProgress',
    'userWords',
    'userPhrases',
    'userSituations',
    'situationFolders',
    'photos',
    'storyAttempts',
  ]
  return keys.every((key) => Object.prototype.hasOwnProperty.call(payload, key))
}

export async function exportData(db) {
  try {
    const payload = {
      settings: await db.getAllSettings(),
      recents: await db.getRecents(),
      favourites: await db.getFavourites(),
      vocabProgress: await db.getAllProgress(),
      userWords: await db.getUserWords(),
      userPhrases: await db.getUserPhrases(),
      userSituations: await db.getUserSituations(),
      situationFolders: await db.getFolders(),
      photos: [],
      storyAttempts: await db.getStoryAttempts(),
    }

    const photos = await db.getAllPhotos()
    payload.photos = await Promise.all(
      photos.map(async (photo) => ({
        ...photo,
        blob: await blobToDataUrl(photo.blob),
      })),
    )

    const data = JSON.stringify(payload, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const today = new Date().toISOString().slice(0, 10)
    const fileName = `changjing-backup-${today}.json`

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('[exportImport] exportData failed', error)
  }
}

export async function importData(db, jsonFile) {
  try {
    const confirmed = window.confirm('This will replace all your existing data. Are you sure?')
    if (!confirmed) return false

    const text = await jsonFile.text()
    const payload = JSON.parse(text)
    if (!validatePayload(payload)) {
      throw new Error('Invalid backup file structure')
    }

    const restoredPhotos = (payload.photos || []).map((photo) => ({
      ...photo,
      blob: dataUrlToBlob(photo.blob),
    }))

    const success = await db.replaceAllData({
      ...payload,
      photos: restoredPhotos,
    })
    return success
  } catch (error) {
    console.error('[exportImport] importData failed', error)
    return false
  }
}
