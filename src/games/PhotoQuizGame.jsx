import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import GameShell from '../components/GameShell.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import { useDB } from '../hooks/useDB.js'
import { useGameVocab } from '../hooks/useGameVocab.js'
import { formatScopeLabel } from '../lib/gameScope.js'
import { bucketLabel, recordReview } from './progress.js'
import { gamePlayPath } from './registry.js'
import { photoWordIdSet, shuffle } from './vocabPhotos.js'

const VARIANTS = {
  'photo-to-word': 'photo-to-word',
  'word-to-photo': 'word-to-photo',
}

export default function PhotoQuizGame({ scope, variantId }) {
  const direction = VARIANTS[variantId] || VARIANTS['photo-to-word']
  const db = useDB()
  const { vocab } = useGameVocab(scope)
  const scopeLabel = formatScopeLabel(scope)
  const scopeKey = scope.type === 'all' ? 'all' : scope.situationIds.join(',')
  const [photoIds, setPhotoIds] = useState(() => new Set())
  const [deck, setDeck] = useState([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [photoShown, setPhotoShown] = useState(false)
  const [photoUrl, setPhotoUrl] = useState('')
  const [reveal, cycleReveal, resetReveal] = useRevealLevel()
  const [stats, setStats] = useState({ got: 0, again: 0 })
  const [bucket, setBucket] = useState(0)

  const refreshPhotoIds = useCallback(async () => {
    const rows = await db.getAllPhotos()
    setPhotoIds(photoWordIdSet(rows))
  }, [db])

  useEffect(() => {
    refreshPhotoIds()
  }, [refreshPhotoIds, vocab])

  const withPhotos = useMemo(
    () => vocab.filter((item) => photoIds.has(item.id)),
    [vocab, photoIds],
  )

  useEffect(() => {
    setDeck(shuffle(withPhotos))
    setIndex(0)
    setStats({ got: 0, again: 0 })
  }, [withPhotos.length, scopeKey, direction])

  const current = deck[index] ?? null
  const finished = deck.length > 0 && index >= deck.length

  useEffect(() => {
    let objectUrl = ''
    let active = true
    setPhotoUrl('')
    setRevealed(false)
    setPhotoShown(false)
    resetReveal()

    if (!current) return undefined

    ;(async () => {
      const row = await db.getPhoto(`photo-${current.id}`)
      if (!active || !row?.blob) return
      objectUrl = URL.createObjectURL(row.blob)
      setPhotoUrl(objectUrl)
      const prog = await db.getProgress(current.id)
      if (active) setBucket(prog?.bucket ?? 0)
    })()

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [current?.id, db, resetReveal])

  async function grade(outcome) {
    if (!current) return
    const nextBucket = await recordReview(db, current.id, outcome)
    setBucket(nextBucket)
    setStats((s) => ({
      got: s.got + (outcome === 'got' ? 1 : 0),
      again: s.again + (outcome === 'again' ? 1 : 0),
    }))
    setIndex((i) => i + 1)
  }

  const title = direction === VARIANTS['word-to-photo'] ? 'Word → photo' : 'Photo → word'
  const subtitle =
    direction === VARIANTS['word-to-photo']
      ? 'Recall your photo, then reveal'
      : 'Recall the word, then reveal'

  if (withPhotos.length === 0) {
    return (
      <GameShell title={title} scopeLabel={scopeLabel} subtitle={subtitle}>
        <div className="rounded-2xl border border-border bg-muted p-6 text-center">
          <p className="font-semibold text-ink">No photos yet</p>
          <p className="mt-1 text-sm text-ink-muted">
            Add photos to words in these situations, or play Photo hunt first.
          </p>
          <Link
            to={gamePlayPath('photo-hunt', scope)}
            className="mt-4 inline-block rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-white"
          >
            Start photo hunt
          </Link>
          <Link
            to="/games"
            className="mt-3 block text-sm font-medium text-coral"
          >
            Back to games
          </Link>
        </div>
      </GameShell>
    )
  }

  if (finished) {
    return (
      <GameShell title={title} scopeLabel={scopeLabel} subtitle="Session complete">
        <div className="rounded-2xl border border-border bg-surface p-6 text-center">
          <p className="text-4xl" aria-hidden>
            ✓
          </p>
          <p className="mt-2 font-semibold text-ink">Deck finished</p>
          <p className="mt-1 text-sm text-ink-muted">
            Got it: {stats.got} · Again: {stats.again}
          </p>
          <button
            type="button"
            className="mt-4 rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-white"
            onClick={() => {
              setDeck(shuffle(withPhotos))
              setIndex(0)
              setStats({ got: 0, again: 0 })
            }}
          >
            Play again
          </button>
          <Link
            to={
              direction === VARIANTS['photo-to-word']
                ? gamePlayPath('photo-quiz', scope, 'word-to-photo')
                : gamePlayPath('photo-quiz', scope, 'photo-to-word')
            }
            className="mt-3 block text-sm font-medium text-coral"
          >
            Try the reverse →
          </Link>
        </div>
      </GameShell>
    )
  }

  return (
    <GameShell
      title={title}
      scopeLabel={scopeLabel}
      subtitle={`${index + 1} / ${deck.length} · ${bucketLabel(bucket)}`}
    >
      {current && direction === VARIANTS['photo-to-word'] ? (
        <div className="space-y-4">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt=""
              className="aspect-[4/3] w-full rounded-2xl object-cover shadow-sm"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-muted text-subtle">
              Loading…
            </div>
          )}
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full rounded-xl border-2 border-coral bg-coral/5 py-3 text-sm font-semibold text-coral"
            >
              Reveal word
            </button>
          ) : (
            <div
              className="rounded-2xl border border-border bg-surface p-4"
              role="button"
              tabIndex={0}
              onClick={cycleReveal}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  cycleReveal()
                }
              }}
            >
              <p className="text-2xl font-bold">{current.chinese}</p>
              {reveal >= 1 ? <p className="mt-1 text-coral">{current.pinyin}</p> : null}
              {reveal >= 2 ? (
                <p className="mt-1 text-sm text-ink-muted">{current.english}</p>
              ) : null}
              <p className="mt-2 text-xs text-subtle">Tap to show more</p>
              <div className="mt-3">
                <SpeakButton text={current.chinese} />
              </div>
            </div>
          )}
          {revealed ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => grade('again')}
                className="rounded-xl border border-border-strong py-3 text-sm font-semibold text-ink-muted"
              >
                Again
              </button>
              <button
                type="button"
                onClick={() => grade('got')}
                className="rounded-xl bg-coral py-3 text-sm font-semibold text-white"
              >
                Got it
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {current && direction === VARIANTS['word-to-photo'] ? (
        <div className="space-y-4">
          <div
            className="rounded-2xl border border-border bg-surface p-6 text-center"
            role="button"
            tabIndex={0}
            onClick={cycleReveal}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                cycleReveal()
              }
            }}
          >
            <p className="text-3xl font-bold text-ink">{current.chinese}</p>
            {reveal >= 1 ? <p className="mt-2 text-lg text-coral">{current.pinyin}</p> : null}
            {reveal >= 2 ? (
              <p className="mt-2 text-sm text-ink-muted">{current.english}</p>
            ) : null}
            <p className="mt-3 text-xs text-subtle">Tap for pinyin / English</p>
            <div className="mt-4 flex justify-center">
              <SpeakButton text={current.chinese} />
            </div>
          </div>
          {!photoShown ? (
            <button
              type="button"
              onClick={() => setPhotoShown(true)}
              className="w-full rounded-xl border-2 border-coral bg-coral/5 py-3 text-sm font-semibold text-coral"
            >
              Show my photo
            </button>
          ) : photoUrl ? (
            <img
              src={photoUrl}
              alt=""
              className="aspect-[4/3] w-full rounded-2xl object-cover shadow-sm"
            />
          ) : null}
          {photoShown ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => grade('again')}
                className="rounded-xl border border-border-strong py-3 text-sm font-semibold text-ink-muted"
              >
                Again
              </button>
              <button
                type="button"
                onClick={() => grade('got')}
                className="rounded-xl bg-coral py-3 text-sm font-semibold text-white"
              >
                Got it
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </GameShell>
  )
}
