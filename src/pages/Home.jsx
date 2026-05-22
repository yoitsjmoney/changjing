import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SituationCard from '../components/SituationCard.jsx'
import BottomNav from '../components/BottomNav.jsx'
import ListViewToolbar from '../components/ListViewToolbar.jsx'
import {
  situations,
  wordCountForSituation,
  situationHasContentMatch,
  searchVocabAndPhrases,
} from '../lib/content.js'
import { applyListOrder, mergeOrderWithItems, nudgeId, reorderIds } from '../lib/listOrder.js'
import { useRecents } from '../hooks/useRecents.js'
import { useSettings } from '../hooks/useSettings.js'
import { subscribeDB, useDB } from '../hooks/useDB.js'
import { COMMON_EMOJIS } from '../lib/userContent.js'
import { enrichUserInput } from '../lib/gemini.js'
import GenerateSituationPack from '../components/GenerateSituationPack.jsx'

export default function Home() {
  const [q, setQ] = useState('')
  const { recents } = useRecents()
  const db = useDB()
  const [userSituations, setUserSituations] = useState([])
  const [userWords, setUserWords] = useState([])
  const [userPhrases, setUserPhrases] = useState([])
  const [folders, setFolders] = useState([])
  const [newSituationOpen, setNewSituationOpen] = useState(false)
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [generatePackOpen, setGeneratePackOpen] = useState(false)
  const [expandedFolders, setExpandedFolders] = useState({})
  const [draft, setDraft] = useState({ emoji: '💬', label: '', chinese: '', pinyin: '', folderId: '' })
  const [folderDraft, setFolderDraft] = useState({ emoji: '📁', name: '' })
  const { settings, updateSettings } = useSettings()
  const [dragSituationId, setDragSituationId] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      const [u, f, w, p] = await Promise.all([
        db.getUserSituations(),
        db.getFolders(),
        db.getUserWords(),
        db.getUserPhrases(),
      ])
      if (!active) return
      setUserSituations(u)
      setFolders(f)
      setUserWords(w)
      setUserPhrases(p)
    }
    load()
    const unsub = subscribeDB(load)
    return () => {
      active = false
      unsub()
    }
  }, [db])

  const searchQuery = q.trim().toLowerCase()

  const allSituations = useMemo(
    () => [...situations, ...userSituations],
    [userSituations],
  )

  const filteredRaw = useMemo(() => {
    if (!searchQuery) return allSituations
    return allSituations.filter((sit) => {
      const hay = `${sit.label} ${sit.chinese} ${sit.pinyin} ${sit.category}`.toLowerCase()
      if (hay.includes(searchQuery)) return true
      return situationHasContentMatch(sit.id, searchQuery, {
        userWords,
        userPhrases,
      })
    })
  }, [searchQuery, allSituations, userWords, userPhrases])

  const situationSortMode = settings.situationSortMode || 'manual'
  const situationOrder = settings.situationOrder || []

  const filtered = useMemo(() => {
    if (searchQuery) return filteredRaw
    const order = mergeOrderWithItems(filteredRaw, situationOrder)
    return applyListOrder(filteredRaw, order, situationSortMode)
  }, [filteredRaw, searchQuery, situationOrder, situationSortMode])

  const setSituationSortMode = useCallback(
    (mode) => {
      if (mode === 'manual') {
        const order = mergeOrderWithItems(filteredRaw, situationOrder)
        const manualList = applyListOrder(filteredRaw, order, 'manual')
        updateSettings({
          situationSortMode: 'manual',
          situationOrder: manualList.map((sit) => sit.id),
        })
        return
      }
      updateSettings({ situationSortMode: mode })
    },
    [filteredRaw, situationOrder, updateSettings],
  )

  const persistSituationOrder = useCallback(
    (nextOrder) => {
      updateSettings({ situationSortMode: 'manual', situationOrder: nextOrder })
    },
    [updateSettings],
  )

  const nudgeSituation = useCallback(
    (id, direction) => {
      const base = mergeOrderWithItems(filteredRaw, situationOrder)
      persistSituationOrder(nudgeId(base, id, direction))
    },
    [filteredRaw, persistSituationOrder, situationOrder],
  )

  function renderSituationCard(sit) {
    return (
      <SituationCard
        key={sit.id}
        situation={sit}
        wordCount={wordCountForSituation(sit.id)}
        manualReorder={!searchQuery && situationSortMode === 'manual'}
        onMoveUp={() => nudgeSituation(sit.id, 'up')}
        onMoveDown={() => nudgeSituation(sit.id, 'down')}
        onDragStart={(e) => {
          if (searchQuery || situationSortMode !== 'manual') return
          setDragSituationId(sit.id)
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('text/plain', sit.id)
        }}
        onDragOver={(e) => {
          if (searchQuery || situationSortMode !== 'manual' || !dragSituationId) return
          e.preventDefault()
        }}
        onDrop={(e) => {
          e.preventDefault()
          const draggedId = e.dataTransfer.getData('text/plain') || dragSituationId
          if (!draggedId || draggedId === sit.id) return
          const base = mergeOrderWithItems(filteredRaw, situationOrder)
          persistSituationOrder(reorderIds(base, draggedId, sit.id))
          setDragSituationId(null)
        }}
      />
    )
  }

  const contentHits = useMemo(() => {
    if (!searchQuery) return { vocab: [], phrases: [] }
    return searchVocabAndPhrases(searchQuery, { userWords, userPhrases })
  }, [searchQuery, userWords, userPhrases])

  const situationById = useMemo(() => {
    const map = new Map()
    for (const sit of allSituations) map.set(sit.id, sit)
    return map
  }, [allSituations])

  const recentSituations = useMemo(
    () =>
      recents
        .map((id) => [...situations, ...userSituations].find((x) => x.id === id))
        .filter(Boolean),
    [recents, userSituations],
  )

  async function suggestChinese(label) {
    if (!label.trim()) return
    try {
      const out = await enrichUserInput(label.trim(), settings)
      setDraft((d) => ({
        ...d,
        chinese: d.chinese || out.chinese || '',
        pinyin: d.pinyin || out.pinyin || '',
      }))
    } catch {
      /* optional AI suggestion */
    }
  }

  async function createSituation() {
    const id = `custom-${Date.now()}`
    await db.saveUserSituation({
      id,
      emoji: draft.emoji,
      label: draft.label,
      english: draft.label,
      chinese: draft.chinese || draft.label,
      pinyin: draft.pinyin || '',
      folderId: draft.folderId || null,
      createdAt: new Date().toISOString(),
    })
    setUserSituations((prev) => [...prev, { ...draft, id }])
    setNewSituationOpen(false)
    setDraft({ emoji: '💬', label: '', chinese: '', pinyin: '', folderId: '' })
  }

  async function createFolder() {
    const id = `folder-${Date.now()}`
    await db.saveFolder({ id, emoji: folderDraft.emoji, name: folderDraft.name, situationIds: [] })
    setFolders((prev) => [...prev, { id, emoji: folderDraft.emoji, name: folderDraft.name, situationIds: [] }])
    setNewFolderOpen(false)
    setFolderDraft({ emoji: '📁', name: '' })
  }

  return (
    <div className="page-shell pb-24">
      <header className="page-header">
        <div className="mx-auto flex max-w-lg flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-chinese text-2xl font-bold tracking-tight text-ink">
                场景
              </h1>
              <p className="text-sm text-ink-muted">Chǎngjǐng · situational Chinese</p>
            </div>
            <Link
              to="/games"
              className="shrink-0 rounded-full border border-coral/25 bg-coral-light px-3.5 py-1.5 text-xs font-semibold text-coral transition-colors hover:border-coral/40"
            >
              Games
            </Link>
          </div>
          <label className="sr-only" htmlFor="sit-search">
            Search situations, words, and phrases
          </label>
          <input
            id="sit-search"
            type="search"
            placeholder="Search situations, words, phrases…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input-field"
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-6 pt-5">
        {searchQuery &&
        (contentHits.vocab.length > 0 || contentHits.phrases.length > 0) ? (
          <section className="mb-6" aria-label="Matching words and phrases">
            <h2 className="section-label">Words &amp; phrases</h2>
            <ul className="space-y-2">
              {contentHits.vocab.map(({ item, situationId, mine }) => {
                const sit = situationById.get(situationId)
                return (
                  <li key={`v-${situationId}-${item.id}-${mine ? 'u' : 'b'}`}>
                    <Link
                      to={`/s/${situationId}`}
                      className="card-interactive flex items-center gap-3 px-3 py-2.5"
                    >
                      <span className="text-xl" aria-hidden>
                        {sit?.emoji || '🀄'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="font-chinese block font-semibold text-ink">
                          {item.chinese}
                        </span>
                        <span className="pinyin-text block text-xs">{item.pinyin}</span>
                        <span className="block text-xs text-ink-muted">
                          {item.english}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-[10px] text-subtle">
                        <span className="block font-medium text-ink-muted">
                          {sit?.chinese || situationId}
                        </span>
                        <span className="block">Word{mine ? ' · mine' : ''}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
              {contentHits.phrases.map(({ item, situationId, mine }) => {
                const sit = situationById.get(situationId)
                return (
                  <li key={`p-${situationId}-${item.id}-${mine ? 'u' : 'b'}`}>
                    <Link
                      to={`/s/${situationId}`}
                      className="card-interactive flex items-center gap-3 px-3 py-2.5"
                    >
                      <span className="text-xl" aria-hidden>
                        {sit?.emoji || '🀄'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="font-chinese block font-semibold text-ink">
                          {item.chinese}
                        </span>
                        <span className="pinyin-text block text-xs">{item.pinyin}</span>
                        <span className="block text-xs text-ink-muted">
                          {item.english}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-[10px] text-subtle">
                        <span className="block font-medium text-ink-muted">
                          {sit?.chinese || situationId}
                        </span>
                        <span className="block">Phrase{mine ? ' · mine' : ''}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        {recentSituations.length > 0 && !searchQuery ? (
          <section className="mb-6" aria-label="Recently viewed">
            <h2 className="section-label">Recents</h2>
            <div className="-mx-1 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
              {recentSituations.map((sit) => (
                <Link
                  key={sit.id}
                  to={`/s/${sit.id}`}
                  className="card-interactive flex min-w-[148px] shrink-0 flex-col px-3.5 py-3.5"
                >
                  <span className="text-2xl">{sit.emoji}</span>
                  <span className="font-chinese mt-2 text-sm font-semibold text-ink">{sit.chinese}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-label="All situations">
          <h2 className="section-label">Situations</h2>
          {!searchQuery ? (
            <div className="mb-3">
              <ListViewToolbar
                sortMode={situationSortMode}
                onSortModeChange={setSituationSortMode}
                manualHint={
                  situationSortMode === 'manual'
                    ? 'Drag situation cards or use ↑↓ to reorder.'
                    : null
                }
              />
            </div>
          ) : null}
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <button type="button" className="btn-ghost" onClick={() => setGeneratePackOpen(true)}>
              ✨ Generate pack
            </button>
            <button type="button" className="btn-ghost" onClick={() => setNewSituationOpen(true)}>+ New situation</button>
            <button type="button" className="btn-ghost" onClick={() => setNewFolderOpen(true)}>+ New folder</button>
          </div>
          {folders.map((folder) => {
            const inFolder = filtered.filter((s) => s.folderId === folder.id || folder.situationIds?.includes(s.id))
            return (
              <div key={folder.id} className="card mb-3 p-2">
                <button type="button" onClick={() => setExpandedFolders((m) => ({ ...m, [folder.id]: !m[folder.id] }))} className="flex w-full items-center justify-between px-2 py-1 text-left">
                  <span className="font-medium">{folder.emoji} {folder.name}</span>
                  <span>{expandedFolders[folder.id] ? '−' : '+'}</span>
                </button>
                {expandedFolders[folder.id] ? (
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {inFolder.map((sit) => renderSituationCard(sit))}
                  </div>
                ) : null}
              </div>
            )
          })}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {filtered
              .filter((sit) => !sit.folderId && !folders.some((f) => f.situationIds?.includes(sit.id)))
              .map((sit) => (
                <div key={sit.id}>{renderSituationCard(sit)}</div>
              ))}
          </div>
          {filtered.length === 0 &&
          contentHits.vocab.length === 0 &&
          contentHits.phrases.length === 0 &&
          searchQuery ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              No situations, words, or phrases match your search.
            </p>
          ) : null}
        </section>
      </main>

      <Link
        to="/chat"
        className="fab fixed bottom-[5.5rem] right-4 z-50 h-14 w-14 md:bottom-24"
        aria-label="Open chat tutor"
      >
        <svg
          className="h-7 w-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="M21 15a8 8 0 0 1-8 8H8l-5 3v-3a8 8 0 1 1 18-8z" />
        </svg>
      </Link>

      <BottomNav />
      {newSituationOpen ? (
        <div className="modal-backdrop" onClick={() => setNewSituationOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-ink">New situation</h2>
            <div className="mt-3 grid grid-cols-8 gap-1.5">
              {COMMON_EMOJIS.map((emoji) => <button key={emoji} type="button" className={`rounded-lg p-1.5 text-lg transition-colors ${draft.emoji === emoji ? 'bg-coral-light ring-2 ring-coral/30' : 'bg-muted hover:bg-surface-hover'}`} onClick={() => setDraft((d) => ({ ...d, emoji }))}>{emoji}</button>)}
            </div>
            <input className="input-field mt-3" placeholder="Label (English)" value={draft.label} onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))} onBlur={() => suggestChinese(draft.label)} />
            <input className="input-field mt-2" placeholder="Chinese" value={draft.chinese} onChange={(e) => setDraft((d) => ({ ...d, chinese: e.target.value }))} />
            <input className="input-field mt-2" placeholder="Pinyin" value={draft.pinyin} onChange={(e) => setDraft((d) => ({ ...d, pinyin: e.target.value }))} />
            <select className="input-field mt-2" value={draft.folderId} onChange={(e) => setDraft((d) => ({ ...d, folderId: e.target.value }))}>
              <option value="">No folder</option>
              {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" onClick={createSituation} className="btn-primary mt-4 w-full">Create</button>
          </div>
        </div>
      ) : null}
      {newFolderOpen ? (
        <div className="modal-backdrop" onClick={() => setNewFolderOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-ink">New folder</h2>
            <input className="input-field mt-3" placeholder="Emoji" value={folderDraft.emoji} onChange={(e) => setFolderDraft((d) => ({ ...d, emoji: e.target.value }))} />
            <input className="input-field mt-2" placeholder="Folder name" value={folderDraft.name} onChange={(e) => setFolderDraft((d) => ({ ...d, name: e.target.value }))} />
            <button type="button" onClick={createFolder} className="btn-primary mt-4 w-full">Create</button>
          </div>
        </div>
      ) : null}
      <GenerateSituationPack
        open={generatePackOpen}
        onClose={() => setGeneratePackOpen(false)}
        folders={folders}
      />
    </div>
  )
}
