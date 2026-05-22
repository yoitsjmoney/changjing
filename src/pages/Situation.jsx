import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { mergeSituationVocab } from '../lib/mergeSituationVocab.js'
import { applyListOrder, mergeOrderWithItems, nudgeId, reorderIds } from '../lib/listOrder.js'
import BottomNav from '../components/BottomNav.jsx'
import VocabCard from '../components/VocabCard.jsx'
import PhraseRow from '../components/PhraseRow.jsx'
import ListViewToolbar from '../components/ListViewToolbar.jsx'
import {
  getPhrasesForSituation,
  getSituation,
  getVocabForSituation,
} from '../lib/content.js'
import { useRecents } from '../hooks/useRecents.js'
import { useFavourites } from '../hooks/useFavourites.js'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import { useSettings } from '../hooks/useSettings.js'
import { useDB } from '../hooks/useDB.js'

const HSK_LEVELS = [null, 1, 2, 3, 4, 5, 6]

export default function Situation() {
  const { situationId } = useParams()
  const meta = situationId ? getSituation(situationId) : null
  const vocabAll = useMemo(
    () => (situationId ? getVocabForSituation(situationId) : []),
    [situationId],
  )
  const phrasesAll = useMemo(
    () => (situationId ? getPhrasesForSituation(situationId) : []),
    [situationId],
  )
  const [tab, setTab] = useState('vocab')
  const [hskFilter, setHskFilter] = useState(null)
  const [userWords, setUserWords] = useState([])
  const [userPhrases, setUserPhrases] = useState([])
  const db = useDB()
  const { pushRecent } = useRecents()
  const { isVocabFavourite, isPhraseFavourite, toggleVocab, togglePhrase } =
    useFavourites()
  const { settings, updateSettings } = useSettings()
  const [headerReveal, cycleHeaderReveal, resetHeaderReveal] = useRevealLevel()
  const [dragVocabId, setDragVocabId] = useState(null)
  const [dragPhraseId, setDragPhraseId] = useState(null)

  useEffect(() => {
    if (situationId && meta) pushRecent(situationId)
  }, [situationId, meta, pushRecent])

  useEffect(() => {
    resetHeaderReveal()
  }, [situationId, resetHeaderReveal])

  const reloadUserContent = useCallback(async () => {
    const [words, phrases] = await Promise.all([db.getUserWords(), db.getUserPhrases()])
    setUserWords(words)
    setUserPhrases(phrases)
  }, [db])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [words, phrases] = await Promise.all([db.getUserWords(), db.getUserPhrases()])
      if (cancelled) return
      setUserWords(words)
      setUserPhrases(phrases)
    })()
    return () => {
      cancelled = true
    }
  }, [db])

  const vocabMerged = useMemo(
    () => mergeSituationVocab(situationId, vocabAll, userWords, hskFilter),
    [vocabAll, userWords, hskFilter, situationId],
  )

  const vocabSortMode = settings.vocabSortModes?.[situationId] || 'manual'
  const vocabOrder = settings.vocabOrders?.[situationId] || []

  const vocab = useMemo(() => {
    const order = mergeOrderWithItems(vocabMerged, vocabOrder)
    return applyListOrder(vocabMerged, order, vocabSortMode)
  }, [vocabMerged, vocabOrder, vocabSortMode])

  const setVocabSortMode = useCallback(
    (mode) => {
      const modes = { ...settings.vocabSortModes, [situationId]: mode }
      if (mode === 'manual') {
        const order = mergeOrderWithItems(vocabMerged, vocabOrder)
        const manualList = applyListOrder(vocabMerged, order, 'manual')
        updateSettings({
          vocabSortModes: modes,
          vocabOrders: {
            ...settings.vocabOrders,
            [situationId]: manualList.map((item) => item.id),
          },
        })
        return
      }
      updateSettings({ vocabSortModes: modes })
    },
    [situationId, settings.vocabOrders, settings.vocabSortModes, updateSettings, vocabMerged, vocabOrder],
  )

  const persistVocabOrder = useCallback(
    (nextOrder) => {
      updateSettings({
        vocabSortModes: { ...settings.vocabSortModes, [situationId]: 'manual' },
        vocabOrders: { ...settings.vocabOrders, [situationId]: nextOrder },
      })
    },
    [situationId, settings.vocabOrders, settings.vocabSortModes, updateSettings],
  )

  const nudgeVocab = useCallback(
    (id, direction) => {
      const base = mergeOrderWithItems(vocabMerged, vocabOrder)
      persistVocabOrder(nudgeId(base, id, direction))
    },
    [persistVocabOrder, vocabMerged, vocabOrder],
  )

  const phrasesMerged = useMemo(() => {
    const merged = [
      ...phrasesAll,
      ...userPhrases
        .filter(
          (p) =>
            p.primarySituationId === situationId || (Array.isArray(p.situationIds) && p.situationIds.includes(situationId)),
        )
        .map((p) => ({ ...p, mine: true })),
    ]
    if (hskFilter == null) return merged
    return merged.filter(
      (p) => p.hsk == null || p.hsk === hskFilter,
    )
  }, [phrasesAll, userPhrases, hskFilter, situationId])

  const phraseSortMode = settings.phraseSortModes?.[situationId] || 'manual'
  const phraseOrder = settings.phraseOrders?.[situationId] || []

  const phrases = useMemo(() => {
    const order = mergeOrderWithItems(phrasesMerged, phraseOrder)
    return applyListOrder(phrasesMerged, order, phraseSortMode)
  }, [phrasesMerged, phraseOrder, phraseSortMode])

  const setPhraseSortMode = useCallback(
    (mode) => {
      const modes = { ...settings.phraseSortModes, [situationId]: mode }
      if (mode === 'manual') {
        const order = mergeOrderWithItems(phrasesMerged, phraseOrder)
        const manualList = applyListOrder(phrasesMerged, order, 'manual')
        updateSettings({
          phraseSortModes: modes,
          phraseOrders: {
            ...settings.phraseOrders,
            [situationId]: manualList.map((item) => item.id),
          },
        })
        return
      }
      updateSettings({ phraseSortModes: modes })
    },
    [situationId, settings.phraseOrders, settings.phraseSortModes, updateSettings, phrasesMerged, phraseOrder],
  )

  const persistPhraseOrder = useCallback(
    (nextOrder) => {
      updateSettings({
        phraseSortModes: { ...settings.phraseSortModes, [situationId]: 'manual' },
        phraseOrders: { ...settings.phraseOrders, [situationId]: nextOrder },
      })
    },
    [situationId, settings.phraseOrders, settings.phraseSortModes, updateSettings],
  )

  const nudgePhrase = useCallback(
    (id, direction) => {
      const base = mergeOrderWithItems(phrasesMerged, phraseOrder)
      persistPhraseOrder(nudgeId(base, id, direction))
    },
    [persistPhraseOrder, phrasesMerged, phraseOrder],
  )

  if (!situationId || !meta) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="page-shell">
      <header className="page-header-static">
        <Link to="/" className="link-back">
          ← Home
        </Link>
        <div className="mt-3 flex items-start gap-3">
          <span className="text-4xl leading-none" aria-hidden>
            {meta.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div
              role="button"
              tabIndex={0}
              onClick={cycleHeaderReveal}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  cycleHeaderReveal()
                }
              }}
              className="w-full max-w-md rounded-lg px-1 py-1 outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-coral/35"
              aria-label={
                headerReveal === 0
                  ? 'Show pinyin'
                  : headerReveal === 1
                    ? 'Show English'
                    : 'Hide pinyin and English'
              }
            >
              <h1 className="font-chinese text-2xl font-bold text-ink">{meta.chinese}</h1>
              {headerReveal >= 1 ? (
                <p className="pinyin-text mt-1">{meta.pinyin}</p>
              ) : null}
              {headerReveal >= 2 ? (
                <p className="mt-1 text-sm text-ink-muted">{meta.label}</p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-1.5">
            <Link
              to="/games"
              className="rounded-xl border border-coral/30 bg-coral-light px-3 py-2 text-center text-xs font-semibold text-coral"
            >
              🎮 Games
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-add-photo'))}
              className="btn-secondary px-3 py-2 text-xs"
            >
              📷 Add photo
            </button>
          </div>
        </div>

        <div className="tab-bar mt-4" role="tablist" aria-label="Content type">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'vocab'}
            className={`tab-bar-btn ${tab === 'vocab' ? 'tab-bar-btn-active' : 'tab-bar-btn-inactive'}`}
            onClick={() => setTab('vocab')}
          >
            Vocab
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'phrases'}
            className={`tab-bar-btn ${tab === 'phrases' ? 'tab-bar-btn-active' : 'tab-bar-btn-inactive'}`}
            onClick={() => setTab('phrases')}
          >
            Phrases
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" aria-label="HSK filter">
          {HSK_LEVELS.map((lvl) => {
            const label = lvl == null ? 'All' : `HSK${lvl}`
            const active = hskFilter === lvl
            return (
              <button
                key={label}
                type="button"
                onClick={() => setHskFilter(lvl)}
                className={`chip ${active ? 'chip-active' : ''}`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <div className="mt-4">
          <ListViewToolbar
            showImages={tab === 'vocab' ? settings.showVocabImages : undefined}
            onShowImagesChange={
              tab === 'vocab'
                ? (on) => updateSettings({ showVocabImages: on })
                : undefined
            }
            sortMode={tab === 'vocab' ? vocabSortMode : phraseSortMode}
            onSortModeChange={tab === 'vocab' ? setVocabSortMode : setPhraseSortMode}
            manualHint={
              tab === 'vocab' && vocabSortMode === 'manual'
                ? 'Drag cards or use ↑↓ to reorder.'
                : tab === 'phrases' && phraseSortMode === 'manual'
                  ? 'Drag rows or use ↑↓ to reorder.'
                  : null
            }
          />
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-4">
        {tab === 'vocab' ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {vocab.map((item) => (
              <VocabCard
                key={item.id}
                item={item}
                starred={isVocabFavourite(situationId, item.id)}
                onToggleStar={() => toggleVocab(situationId, item.id)}
                onUserWordsChanged={reloadUserContent}
                showImageSection={settings.showVocabImages}
                manualReorder={vocabSortMode === 'manual'}
                onMoveUp={() => nudgeVocab(item.id, 'up')}
                onMoveDown={() => nudgeVocab(item.id, 'down')}
                onDragStart={(e) => {
                  if (vocabSortMode !== 'manual') return
                  setDragVocabId(item.id)
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', item.id)
                }}
                onDragOver={(e) => {
                  if (vocabSortMode !== 'manual' || !dragVocabId) return
                  e.preventDefault()
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  const draggedId = e.dataTransfer.getData('text/plain') || dragVocabId
                  if (!draggedId || draggedId === item.id) return
                  const base = mergeOrderWithItems(vocabMerged, vocabOrder)
                  persistVocabOrder(reorderIds(base, draggedId, item.id))
                  setDragVocabId(null)
                }}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {phrases.map((phrase) => (
              <PhraseRow
                key={phrase.id}
                phrase={phrase}
                situationId={situationId}
                starred={isPhraseFavourite(situationId, phrase.id)}
                onToggleStar={() => togglePhrase(situationId, phrase.id)}
                manualReorder={phraseSortMode === 'manual'}
                onMoveUp={() => nudgePhrase(phrase.id, 'up')}
                onMoveDown={() => nudgePhrase(phrase.id, 'down')}
                onDragStart={(e) => {
                  if (phraseSortMode !== 'manual') return
                  setDragPhraseId(phrase.id)
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', phrase.id)
                }}
                onDragOver={(e) => {
                  if (phraseSortMode !== 'manual' || !dragPhraseId) return
                  e.preventDefault()
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  const draggedId = e.dataTransfer.getData('text/plain') || dragPhraseId
                  if (!draggedId || draggedId === phrase.id) return
                  const base = mergeOrderWithItems(phrasesMerged, phraseOrder)
                  persistPhraseOrder(reorderIds(base, draggedId, phrase.id))
                  setDragPhraseId(null)
                }}
              />
            ))}
          </div>
        )}

        {tab === 'vocab' && vocab.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            No vocabulary at this HSK filter.
          </p>
        ) : null}
        {tab === 'phrases' && phrases.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            No phrases at this HSK filter.
          </p>
        ) : null}
      </main>

      <Link
        to={`/chat/${situationId}`}
        className="fab fixed bottom-[5.5rem] left-1/2 z-50 -translate-x-1/2 px-5 py-3 text-sm font-semibold"
      >
        Chat about this
      </Link>

      <BottomNav />
    </div>
  )
}
