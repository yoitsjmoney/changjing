import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GameShell from '../components/GameShell.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import { useGameVocab } from '../hooks/useGameVocab.js'
import { useSettings } from '../hooks/useSettings.js'
import { formatScopeLabel } from '../lib/gameScope.js'
import { pinyinMatches } from '../lib/pinyinMatch.js'
import { gameSetupPath } from './registry.js'
import { shuffle } from './vocabPhotos.js'

const DEFAULT_WORD_COUNT = 5

export default function PinyinTypeGame({ scope, wordCount: wordCountProp }) {
  const { settings } = useSettings()
  const { vocab } = useGameVocab(scope)
  const scopeLabel = formatScopeLabel(scope)

  const wordCount = useMemo(() => {
    const n = Number(wordCountProp ?? settings.pinyinTypeWordCount ?? DEFAULT_WORD_COUNT)
    if (!Number.isFinite(n)) return DEFAULT_WORD_COUNT
    return Math.min(30, Math.max(1, Math.round(n)))
  }, [wordCountProp, settings.pinyinTypeWordCount])

  const pool = useMemo(
    () => vocab.filter((item) => item.pinyin?.trim() && item.chinese?.trim()),
    [vocab],
  )

  const [deck, setDeck] = useState([])
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [phase, setPhase] = useState('answer')
  const [stats, setStats] = useState({ correct: 0, unknown: 0, wrong: 0 })
  const inputRef = useRef(null)

  const scopeKey = scope.type === 'all' ? 'all' : scope.situationIds.join(',')

  useEffect(() => {
    setDeck(shuffle(pool).slice(0, Math.min(wordCount, pool.length)))
    setIndex(0)
    setInput('')
    setPhase('answer')
    setStats({ correct: 0, unknown: 0, wrong: 0 })
  }, [scopeKey, wordCount, pool.length])

  const current = deck[index] ?? null
  const finished = deck.length > 0 && index >= deck.length

  useEffect(() => {
    if (phase === 'answer' && current) {
      inputRef.current?.focus()
    }
  }, [phase, current?.id])

  function advance(wasCorrect, wasUnknown) {
    setStats((s) => ({
      correct: s.correct + (wasCorrect ? 1 : 0),
      unknown: s.unknown + (wasUnknown ? 1 : 0),
      wrong: s.wrong + (!wasCorrect && !wasUnknown ? 1 : 0),
    }))
    setIndex((i) => i + 1)
    setInput('')
    setPhase('answer')
  }

  function onCheck() {
    if (!current || phase !== 'answer') return
    if (pinyinMatches(input, current.pinyin)) {
      setPhase('correct')
      window.setTimeout(() => advance(true, false), 700)
      return
    }
    setPhase('wrong')
  }

  function onDontKnow() {
    if (!current) return
    setPhase('revealed')
  }

  function onContinueAfterReveal() {
    advance(false, true)
  }

  if (pool.length === 0) {
    return (
      <GameShell title="Type pinyin" scopeLabel={scopeLabel}>
        <p className="text-center text-sm text-ink-muted">
          No words with pinyin in the selected situations.
        </p>
        <Link to="/games" className="mt-4 block text-center text-sm font-medium text-coral">
          Back to games
        </Link>
      </GameShell>
    )
  }

  if (finished) {
    return (
      <GameShell title="Type pinyin" scopeLabel={scopeLabel} subtitle="Round complete">
        <div className="rounded-2xl border border-border bg-surface p-6 text-center">
          <p className="text-4xl" aria-hidden>
            ✓
          </p>
          <p className="mt-2 font-semibold text-ink">Done</p>
          <p className="mt-2 text-sm text-ink-muted">
            Typed correctly: {stats.correct} · I don&apos;t know: {stats.unknown}
          </p>
          <button
            type="button"
            className="mt-4 w-full rounded-xl bg-coral py-3 text-sm font-semibold text-white"
            onClick={() => {
              setDeck(shuffle(pool).slice(0, Math.min(wordCount, pool.length)))
              setIndex(0)
              setStats({ correct: 0, unknown: 0, wrong: 0 })
            }}
          >
            Play again
          </button>
          <Link
            to={gameSetupPath('pinyin-type')}
            className="mt-3 block text-sm font-medium text-coral"
          >
            Change settings
          </Link>
        </div>
      </GameShell>
    )
  }

  return (
    <GameShell
      title="Type pinyin"
      scopeLabel={scopeLabel}
      subtitle={`${index + 1} / ${deck.length}`}
    >
      {current ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
            <p className="text-4xl font-bold text-ink">{current.chinese}</p>
            <div className="mt-4 flex justify-center">
              <SpeakButton text={current.chinese} />
            </div>
          </div>

          {phase === 'revealed' ? (
            <div className="rounded-xl border border-coral/30 bg-coral/5 p-4 text-center">
              <p className="text-sm text-ink-muted">Pinyin</p>
              <p className="text-xl font-semibold text-coral">{current.pinyin}</p>
              {current.english ? (
                <p className="mt-1 text-sm text-ink-muted">{current.english}</p>
              ) : null}
              <button
                type="button"
                onClick={onContinueAfterReveal}
                className="mt-4 w-full rounded-xl bg-coral py-3 text-sm font-semibold text-white"
              >
                Next
              </button>
            </div>
          ) : (
            <>
              <label htmlFor="pinyin-input" className="sr-only">
                Type pinyin for {current.chinese}
              </label>
              <input
                id="pinyin-input"
                ref={inputRef}
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={input}
                disabled={phase === 'correct'}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (phase === 'wrong') setPhase('answer')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (phase === 'answer') onCheck()
                  }
                }}
                placeholder="Type pinyin…"
                className={`w-full rounded-xl border px-4 py-3 text-lg outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 ${
                  phase === 'wrong'
                    ? 'border-red-300 bg-red-50'
                    : phase === 'correct'
                      ? 'border-green-400 bg-green-50'
                      : 'border-border'
                }`}
              />

              {phase === 'wrong' ? (
                <p className="text-center text-sm text-red-600">Not quite — try again or tap I don&apos;t know</p>
              ) : null}
              {phase === 'correct' ? (
                <p className="text-center text-sm font-medium text-green-700">Correct!</p>
              ) : null}

              <button
                type="button"
                onClick={onCheck}
                disabled={!input.trim() || phase === 'correct'}
                className="w-full rounded-xl bg-coral py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                Check
              </button>
              <button
                type="button"
                onClick={onDontKnow}
                disabled={phase === 'correct'}
                className="w-full rounded-xl border border-border py-3 text-sm font-medium text-ink-muted"
              >
                I don&apos;t know
              </button>
            </>
          )}
        </div>
      ) : null}
    </GameShell>
  )
}
