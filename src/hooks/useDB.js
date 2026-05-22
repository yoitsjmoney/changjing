import { useMemo } from 'react'
import { openDB } from 'idb'

const DB_NAME = 'changjing_db'
const DB_VERSION = 1
const MAX_RECENTS = 5

const STORE_NAMES = {
  settings: 'settings',
  recents: 'recents',
  favourites: 'favourites',
  vocabProgress: 'vocabProgress',
  userWords: 'userWords',
  userPhrases: 'userPhrases',
  userSituations: 'userSituations',
  situationFolders: 'situationFolders',
  photos: 'photos',
  storyAttempts: 'storyAttempts',
}

const listeners = new Set()

function emit() {
  listeners.forEach((listener) => listener())
}

export function subscribeDB(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function parseJSON(raw, fallback) {
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function buildFavouriteId(type, itemId, situationId) {
  return `${type}-${situationId}-${itemId}`
}

async function migrateFromLocalStorage(db) {
  if (typeof window === 'undefined') return

  const settingsRaw = localStorage.getItem('changjing_settings')
  const recentsRaw = localStorage.getItem('changjing_recents')
  const favouritesRaw = localStorage.getItem('changjing_favourites')

  const hasData = settingsRaw || recentsRaw || favouritesRaw
  if (!hasData) return

  try {
    if (settingsRaw) {
      const settings = parseJSON(settingsRaw, {})
      const entries = Object.entries(settings).filter(([key]) => typeof key === 'string')
      for (const [key, value] of entries) {
        await db.put(STORE_NAMES.settings, { key, value })
      }
    }

    if (recentsRaw) {
      const recents = parseJSON(recentsRaw, [])
      if (Array.isArray(recents)) {
        const baseTime = Date.now()
        for (let i = 0; i < recents.length; i += 1) {
          const situationId = recents[i]
          if (typeof situationId !== 'string') continue
          await db.put(STORE_NAMES.recents, {
            situationId,
            visitedAt: new Date(baseTime - i * 1000).toISOString(),
          })
        }
      }
    }

    if (favouritesRaw) {
      const favourites = parseJSON(favouritesRaw, { vocab: [], phrases: [] })
      const savedAt = new Date().toISOString()
      const vocab = Array.isArray(favourites.vocab) ? favourites.vocab : []
      const phrases = Array.isArray(favourites.phrases) ? favourites.phrases : []

      for (const item of vocab) {
        if (!item || typeof item.itemId !== 'string' || typeof item.situationId !== 'string') {
          continue
        }
        const id = buildFavouriteId('vocab', item.itemId, item.situationId)
        await db.put(STORE_NAMES.favourites, {
          id,
          type: 'vocab',
          itemId: item.itemId,
          situationId: item.situationId,
          savedAt,
        })
      }

      for (const item of phrases) {
        if (!item || typeof item.itemId !== 'string' || typeof item.situationId !== 'string') {
          continue
        }
        const id = buildFavouriteId('phrase', item.itemId, item.situationId)
        await db.put(STORE_NAMES.favourites, {
          id,
          type: 'phrase',
          itemId: item.itemId,
          situationId: item.situationId,
          savedAt,
        })
      }
    }

    localStorage.removeItem('changjing_settings')
    localStorage.removeItem('changjing_recents')
    localStorage.removeItem('changjing_favourites')
    console.log('Migration complete')
  } catch (error) {
    console.error('[useDB] migration failed', error)
  }
}

let migrationPromise = null

const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAMES.settings)) {
      db.createObjectStore(STORE_NAMES.settings, { keyPath: 'key' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.recents)) {
      db.createObjectStore(STORE_NAMES.recents, { keyPath: 'situationId' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.favourites)) {
      db.createObjectStore(STORE_NAMES.favourites, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.vocabProgress)) {
      db.createObjectStore(STORE_NAMES.vocabProgress, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.userWords)) {
      db.createObjectStore(STORE_NAMES.userWords, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.userPhrases)) {
      db.createObjectStore(STORE_NAMES.userPhrases, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.userSituations)) {
      db.createObjectStore(STORE_NAMES.userSituations, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.situationFolders)) {
      db.createObjectStore(STORE_NAMES.situationFolders, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.photos)) {
      db.createObjectStore(STORE_NAMES.photos, { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.storyAttempts)) {
      db.createObjectStore(STORE_NAMES.storyAttempts, { keyPath: 'id' })
    }
  },
})

export async function getDB() {
  const db = await dbPromise
  if (!migrationPromise) {
    migrationPromise = migrateFromLocalStorage(db)
  }
  await migrationPromise
  return db
}

function createId(prefix) {
  return `${prefix}-${Date.now()}`
}

function sortByDateDesc(items, key) {
  return [...items].sort((a, b) => {
    const left = new Date(a?.[key] || 0).getTime()
    const right = new Date(b?.[key] || 0).getTime()
    return right - left
  })
}

export function useDB() {
  return useMemo(
    () => ({
      // settings
      async getSetting(key) {
        try {
          const db = await getDB()
          const row = await db.get(STORE_NAMES.settings, key)
          return row?.value
        } catch (error) {
          console.error('[useDB] getSetting failed', error)
          return undefined
        }
      },
      async setSetting(key, value) {
        try {
          const db = await getDB()
          await db.put(STORE_NAMES.settings, { key, value })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] setSetting failed', error)
          return false
        }
      },
      async getAllSettings() {
        try {
          const db = await getDB()
          const rows = await db.getAll(STORE_NAMES.settings)
          return rows.reduce((acc, row) => {
            acc[row.key] = row.value
            return acc
          }, {})
        } catch (error) {
          console.error('[useDB] getAllSettings failed', error)
          return {}
        }
      },

      // recents
      async getRecents() {
        try {
          const db = await getDB()
          const rows = await db.getAll(STORE_NAMES.recents)
          return sortByDateDesc(rows, 'visitedAt')
        } catch (error) {
          console.error('[useDB] getRecents failed', error)
          return []
        }
      },
      async addRecent(situationId) {
        try {
          const db = await getDB()
          const rows = await db.getAll(STORE_NAMES.recents)
          const filtered = rows
            .filter((row) => row.situationId !== situationId)
            .sort(
              (a, b) =>
                new Date(b?.visitedAt || 0).getTime() - new Date(a?.visitedAt || 0).getTime(),
            )

          const next = [{ situationId, visitedAt: new Date().toISOString() }, ...filtered]
          const trimmed = next.slice(0, MAX_RECENTS)

          const tx = db.transaction(STORE_NAMES.recents, 'readwrite')
          await tx.store.clear()
          for (const row of trimmed) {
            await tx.store.put(row)
          }
          await tx.done
          emit()
          return trimmed
        } catch (error) {
          console.error('[useDB] addRecent failed', error)
          return []
        }
      },
      async clearRecents() {
        try {
          const db = await getDB()
          await db.clear(STORE_NAMES.recents)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] clearRecents failed', error)
          return false
        }
      },

      // favourites
      async getFavourites() {
        try {
          const db = await getDB()
          return await db.getAll(STORE_NAMES.favourites)
        } catch (error) {
          console.error('[useDB] getFavourites failed', error)
          return []
        }
      },
      async addFavourite(item) {
        try {
          const db = await getDB()
          const type = item?.type === 'phrase' ? 'phrase' : 'vocab'
          const itemId = item?.itemId
          const situationId = item?.situationId
          if (!itemId || !situationId) return false

          const id = item.id || buildFavouriteId(type, itemId, situationId)
          await db.put(STORE_NAMES.favourites, {
            id,
            type,
            itemId,
            situationId,
            savedAt: item.savedAt || new Date().toISOString(),
          })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] addFavourite failed', error)
          return false
        }
      },
      async removeFavourite(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.favourites, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] removeFavourite failed', error)
          return false
        }
      },
      async isFavourite(id) {
        try {
          const db = await getDB()
          const row = await db.get(STORE_NAMES.favourites, id)
          return Boolean(row)
        } catch (error) {
          console.error('[useDB] isFavourite failed', error)
          return false
        }
      },

      // vocabProgress
      async getProgress(wordId) {
        try {
          const db = await getDB()
          return await db.get(STORE_NAMES.vocabProgress, wordId)
        } catch (error) {
          console.error('[useDB] getProgress failed', error)
          return null
        }
      },
      async setProgress(wordId, data) {
        try {
          const db = await getDB()
          await db.put(STORE_NAMES.vocabProgress, { id: wordId, ...data })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] setProgress failed', error)
          return false
        }
      },
      async getAllProgress() {
        try {
          const db = await getDB()
          return await db.getAll(STORE_NAMES.vocabProgress)
        } catch (error) {
          console.error('[useDB] getAllProgress failed', error)
          return []
        }
      },
      async resetProgress(wordId) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.vocabProgress, wordId)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] resetProgress failed', error)
          return false
        }
      },

      // userWords
      async getUserWords() {
        try {
          const db = await getDB()
          return sortByDateDesc(await db.getAll(STORE_NAMES.userWords), 'savedAt')
        } catch (error) {
          console.error('[useDB] getUserWords failed', error)
          return []
        }
      },
      async getUserWord(id) {
        try {
          const db = await getDB()
          return await db.get(STORE_NAMES.userWords, id)
        } catch (error) {
          console.error('[useDB] getUserWord failed', error)
          return null
        }
      },
      async saveUserWord(data) {
        try {
          const db = await getDB()
          const id = data?.id || createId('user')
          await db.put(STORE_NAMES.userWords, { ...data, id, savedAt: data?.savedAt || new Date().toISOString() })
          emit()
          return id
        } catch (error) {
          console.error('[useDB] saveUserWord failed', error)
          return null
        }
      },
      async updateUserWord(id, data) {
        try {
          const db = await getDB()
          const current = (await db.get(STORE_NAMES.userWords, id)) || { id }
          await db.put(STORE_NAMES.userWords, { ...current, ...data, id })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] updateUserWord failed', error)
          return false
        }
      },
      async deleteUserWord(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.userWords, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] deleteUserWord failed', error)
          return false
        }
      },

      // userPhrases
      async getUserPhrases() {
        try {
          const db = await getDB()
          return sortByDateDesc(await db.getAll(STORE_NAMES.userPhrases), 'savedAt')
        } catch (error) {
          console.error('[useDB] getUserPhrases failed', error)
          return []
        }
      },
      async saveUserPhrase(data) {
        try {
          const db = await getDB()
          const id = data?.id || createId('user')
          await db.put(STORE_NAMES.userPhrases, { ...data, id, savedAt: data?.savedAt || new Date().toISOString() })
          emit()
          return id
        } catch (error) {
          console.error('[useDB] saveUserPhrase failed', error)
          return null
        }
      },
      async updateUserPhrase(id, data) {
        try {
          const db = await getDB()
          const current = (await db.get(STORE_NAMES.userPhrases, id)) || { id }
          await db.put(STORE_NAMES.userPhrases, { ...current, ...data, id })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] updateUserPhrase failed', error)
          return false
        }
      },
      async deleteUserPhrase(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.userPhrases, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] deleteUserPhrase failed', error)
          return false
        }
      },

      // userSituations
      async getUserSituations() {
        try {
          const db = await getDB()
          return await db.getAll(STORE_NAMES.userSituations)
        } catch (error) {
          console.error('[useDB] getUserSituations failed', error)
          return []
        }
      },
      async saveUserSituation(data) {
        try {
          const db = await getDB()
          if (!data?.id) return null
          await db.put(STORE_NAMES.userSituations, data)
          emit()
          return data.id
        } catch (error) {
          console.error('[useDB] saveUserSituation failed', error)
          return null
        }
      },
      async updateUserSituation(id, data) {
        try {
          const db = await getDB()
          const current = (await db.get(STORE_NAMES.userSituations, id)) || { id }
          await db.put(STORE_NAMES.userSituations, { ...current, ...data, id })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] updateUserSituation failed', error)
          return false
        }
      },
      async deleteUserSituation(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.userSituations, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] deleteUserSituation failed', error)
          return false
        }
      },

      // folders
      async getFolders() {
        try {
          const db = await getDB()
          return await db.getAll(STORE_NAMES.situationFolders)
        } catch (error) {
          console.error('[useDB] getFolders failed', error)
          return []
        }
      },
      async saveFolder(data) {
        try {
          const db = await getDB()
          if (!data?.id) return null
          await db.put(STORE_NAMES.situationFolders, data)
          emit()
          return data.id
        } catch (error) {
          console.error('[useDB] saveFolder failed', error)
          return null
        }
      },
      async updateFolder(id, data) {
        try {
          const db = await getDB()
          const current = (await db.get(STORE_NAMES.situationFolders, id)) || { id }
          await db.put(STORE_NAMES.situationFolders, { ...current, ...data, id })
          emit()
          return true
        } catch (error) {
          console.error('[useDB] updateFolder failed', error)
          return false
        }
      },
      async deleteFolder(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.situationFolders, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] deleteFolder failed', error)
          return false
        }
      },

      // photos
      async getPhoto(id) {
        try {
          const db = await getDB()
          return await db.get(STORE_NAMES.photos, id)
        } catch (error) {
          console.error('[useDB] getPhoto failed', error)
          return null
        }
      },
      async getAllPhotos() {
        try {
          const db = await getDB()
          return await db.getAll(STORE_NAMES.photos)
        } catch (error) {
          console.error('[useDB] getAllPhotos failed', error)
          return []
        }
      },
      async savePhoto(wordId, blob, mimeType) {
        try {
          const db = await getDB()
          const id = `photo-${wordId}`
          await db.put(STORE_NAMES.photos, {
            id,
            wordId,
            blob,
            mimeType: mimeType || blob?.type || 'application/octet-stream',
            savedAt: new Date().toISOString(),
          })
          emit()
          return id
        } catch (error) {
          console.error('[useDB] savePhoto failed', error)
          return null
        }
      },
      async deletePhoto(id) {
        try {
          const db = await getDB()
          await db.delete(STORE_NAMES.photos, id)
          emit()
          return true
        } catch (error) {
          console.error('[useDB] deletePhoto failed', error)
          return false
        }
      },

      // storyAttempts
      async getStoryAttempts() {
        try {
          const db = await getDB()
          return sortByDateDesc(await db.getAll(STORE_NAMES.storyAttempts), 'completedAt')
        } catch (error) {
          console.error('[useDB] getStoryAttempts failed', error)
          return []
        }
      },
      async saveStoryAttempt(data) {
        try {
          const db = await getDB()
          const id = data?.id || createId('story')
          await db.put(STORE_NAMES.storyAttempts, { ...data, id })
          emit()
          return id
        } catch (error) {
          console.error('[useDB] saveStoryAttempt failed', error)
          return null
        }
      },
      async getAttemptsBySituation(situationId) {
        try {
          const db = await getDB()
          const all = await db.getAll(STORE_NAMES.storyAttempts)
          return sortByDateDesc(
            all.filter((attempt) => attempt?.situationId === situationId),
            'completedAt',
          )
        } catch (error) {
          console.error('[useDB] getAttemptsBySituation failed', error)
          return []
        }
      },

      // import/export helper
      async replaceAllData(data) {
        try {
          const db = await getDB()
          const tx = db.transaction(Object.values(STORE_NAMES), 'readwrite')

          for (const name of Object.values(STORE_NAMES)) {
            await tx.objectStore(name).clear()
          }

          const putMany = async (storeName, rows) => {
            if (!Array.isArray(rows)) return
            for (const row of rows) {
              await tx.objectStore(storeName).put(row)
            }
          }

          await putMany(
            STORE_NAMES.settings,
            Object.entries(data.settings || {}).map(([key, value]) => ({ key, value })),
          )
          await putMany(STORE_NAMES.recents, data.recents || [])
          await putMany(STORE_NAMES.favourites, data.favourites || [])
          await putMany(STORE_NAMES.vocabProgress, data.vocabProgress || [])
          await putMany(STORE_NAMES.userWords, data.userWords || [])
          await putMany(STORE_NAMES.userPhrases, data.userPhrases || [])
          await putMany(STORE_NAMES.userSituations, data.userSituations || [])
          await putMany(STORE_NAMES.situationFolders, data.situationFolders || [])
          await putMany(STORE_NAMES.photos, data.photos || [])
          await putMany(STORE_NAMES.storyAttempts, data.storyAttempts || [])
          await tx.done

          emit()
          return true
        } catch (error) {
          console.error('[useDB] replaceAllData failed', error)
          return false
        }
      },
    }),
    [],
  )
}
