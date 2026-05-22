import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GameShell from '../components/GameShell.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import { useDB } from '../hooks/useDB.js'
import { useGameVocab } from '../hooks/useGameVocab.js'
import { formatScopeLabel } from '../lib/gameScope.js'
import { processImageFile } from '../lib/photoBlob.js'
import { PHOTO_HUNT_BATCH, photoWordIdSet, shuffle } from './vocabPhotos.js'
import { gamePlayPath } from './registry.js'

export default function PhotoHuntGame({ scope }) {
  const db = useDB()
  const { vocab } = useGameVocab(scope)
  const scopeLabel = formatScopeLabel(scope)
  const scopeKey = scope.type === 'all' ? 'all' : scope.situationIds.join(',')
  const [photoIds, setPhotoIds] = useState(() => new Set())
  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [reveal, cycleReveal, resetReveal] = useRevealLevel()
  const inputRef = useRef(null)

  const refreshPhotoIds = useCallback(async () => {
    const rows = await db.getAllPhotos()
    setPhotoIds(photoWordIdSet(rows))
  }, [db])

  useEffect(() => {
    refreshPhotoIds()
  }, [refreshPhotoIds, vocab])

  const needsPhoto = useMemo(
    () => vocab.filter((item) => !photoIds.has(item.id)),
    [vocab, photoIds],
  )

  function startRound() {
    setQueue(shuffle(needsPhoto).slice(0, PHOTO_HUNT_BATCH))
    setIndex(0)
  }

  useEffect(() => {
    startRound()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- new round when scope changes
  }, [scopeKey])

  useEffect(() => {
    if (queue.length === 0 && needsPhoto.length > 0) {
      setQueue(shuffle(needsPhoto).slice(0, PHOTO_HUNT_BATCH))
    }
  }, [needsPhoto, queue.length])

  const current = queue[index] ?? null

  useEffect(() => {
    resetReveal()
  }, [current?.id, resetReveal])

  useEffect(() => {
    if (!current || !photoIds.has(current.id)) return
    setIndex((i) => i + 1)
  }, [current, photoIds])

  const done = queue.length > 0 && index >= queue.length
  const allCaptured = needsPhoto.length === 0
  const nothingToHunt = vocab.length > 0 && needsPhoto.length === 0

  async function onPickPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !current) return
    setSaving(true)
    try {
      const safeBlob = await processImageFile(file)
      await db.savePhoto(current.id, safeBlob, safeBlob.type)
      if (current.mine) {
        await db.updateUserWord(current.id, { photoId: `photo-${current.id}` })
      }
      await refreshPhotoIds()
      setIndex((i) => i + 1)
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <GameShell
      title="Photo hunt"
      scopeLabel={scopeLabel}
      subtitle={`${Math.min(index, queue.length)} / ${queue.length || PHOTO_HUNT_BATCH} this round`}
    >
      {allCaptured || nothingToHunt ? (
        <div className="rounded-2xl border border-coral/30 bg-coral/5 p-6 text-center">
          <p className="text-4xl" aria-hidden>
            🎉
          </p>
          <p className="mt-2 font-semibold text-ink">All caught up</p>
          <p className="mt-1 text-sm text-ink-muted">
            Every word in this selection has your photo. Try a quiz or pick more situations.
          </p>
          <Link
            to={gamePlayPath('photo-quiz', scope, 'photo-to-word')}
            className="mt-4 inline-block rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-white"
          >
            Photo → word quiz
          </Link>
        </div>
      ) : null}

      {!allCaptured && !nothingToHunt && done ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-center">
          <p className="font-semibold text-ink">Round complete</p>
          <p className="mt-1 text-sm text-ink-muted">
            {needsPhoto.length} word{needsPhoto.length === 1 ? '' : 's'} still without your photo.
          </p>
          <button
            type="button"
            className="mt-4 rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-white"
            onClick={startRound}
          >
            Hunt again
          </button>
        </div>
      ) : null}

      {!allCaptured && !nothingToHunt && current && !done ? (
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            Take a photo of something that matches this word in real life.
          </p>
          <div
            role="button"
            tabIndex={0}
            onClick={cycleReveal}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                cycleReveal()
              }
            }}
            className="rounded-2xl border border-border bg-surface p-5 text-center shadow-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-coral/35"
            aria-label={
              reveal === 0
                ? 'Show pinyin'
                : reveal === 1
                  ? 'Show English'
                  : 'Hide pinyin and English'
            }
          >
            <p className="text-3xl font-bold text-ink">{current.chinese}</p>
            {reveal >= 1 ? (
              <p className="mt-1 text-lg text-coral">{current.pinyin}</p>
            ) : null}
            {reveal >= 2 ? (
              <p className="mt-2 text-sm text-ink-muted">{current.english}</p>
            ) : null}
            <p className="mt-3 text-xs text-subtle">Tap for pinyin, then English</p>
            <div className="mt-4 flex justify-center" onClick={(e) => e.stopPropagation()}>
              <SpeakButton text={current.chinese} label={`Speak ${current.chinese}`} />
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => inputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral py-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Saving…' : '📷 Take photo'}
          </button>
          <button
            type="button"
            className="w-full text-sm font-medium text-ink-muted"
            onClick={() => setIndex((i) => i + 1)}
          >
            Skip for now
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPickPhoto}
          />
        </div>
      ) : null}

      {vocab.length === 0 ? (
        <p className="text-center text-sm text-ink-muted">
          No vocabulary in the selected situations.
        </p>
      ) : null}
    </GameShell>
  )
}
