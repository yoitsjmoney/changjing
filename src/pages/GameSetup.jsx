import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import { gamePlayPath, getGame, gameSetupPath } from '../games/registry.js'
import { getAllSituations } from '../lib/userContent.js'
import { useDB } from '../hooks/useDB.js'
import { useSettings } from '../hooks/useSettings.js'

export default function GameSetup() {
  const { gameId, variantId } = useParams()
  const [searchParams] = useSearchParams()
  const db = useDB()
  const { settings, updateSettings } = useSettings()
  const game = gameId ? getGame(gameId) : null
  const wordCountCfg = game?.wordCount

  const [allSituations, setAllSituations] = useState([])
  const [wordCount, setWordCount] = useState(
    () => settings.pinyinTypeWordCount ?? wordCountCfg?.default ?? 5,
  )
  const [selectAll, setSelectAll] = useState(false)
  const [selected, setSelected] = useState(() => new Set())

  useEffect(() => {
    getAllSituations(db).then(setAllSituations)
  }, [db])

  const presetIds = useMemo(() => {
    const raw = searchParams.get('situations')?.trim()
    if (!raw) return []
    return raw.split(',').map((s) => s.trim()).filter(Boolean)
  }, [searchParams])

  useEffect(() => {
    if (presetIds.length === 0) return
    setSelectAll(false)
    setSelected(new Set(presetIds))
  }, [presetIds.join(',')])

  useEffect(() => {
    if (!wordCountCfg?.settingKey) return
    const stored = settings[wordCountCfg.settingKey]
    if (typeof stored === 'number') setWordCount(stored)
  }, [settings, wordCountCfg?.settingKey])

  if (!game) return <Navigate to="/games" replace />

  if (game.variants?.length) {
    const valid = game.variants.some((v) => v.id === variantId)
    if (!valid) return <Navigate to="/games" replace />
  } else if (variantId) {
    return <Navigate to="/games" replace />
  }

  const variant = game.variants?.find((v) => v.id === variantId)
  const title = variant ? variant.title : game.title
  const description = variant ? variant.description : game.description

  function toggleSituation(id) {
    setSelectAll(false)
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function onToggleAll() {
    setSelectAll((v) => {
      const next = !v
      if (next) setSelected(new Set())
      return next
    })
  }

  const canStart = selectAll || selected.size > 0
  const scope = selectAll
    ? { type: 'all' }
    : { type: 'situations', situationIds: [...selected] }

  const minWords = wordCountCfg?.min ?? 1
  const maxWords = wordCountCfg?.max ?? 30
  const clampedCount = Math.min(maxWords, Math.max(minWords, wordCount))

  function persistWordCount(next) {
    const v = Math.min(maxWords, Math.max(minWords, next))
    setWordCount(v)
    if (wordCountCfg?.settingKey) {
      updateSettings({ [wordCountCfg.settingKey]: v })
    }
  }

  const playUrl = canStart
    ? gamePlayPath(game.id, scope, variantId, { wordCount: clampedCount })
    : '#'

  return (
    <div className="page-shell-narrow">
      <header className="page-header-static">
        <Link to="/games" className="link-back">
          ← Games
        </Link>
        <h1 className="mt-2 text-xl font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </header>

      <main className="px-4 py-4">
        {wordCountCfg ? (
          <section className="mb-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">
              Words per round
            </h2>
            <div className="flex items-center justify-center gap-4 rounded-xl border border-border-200 bg-surface px-4 py-3">
              <button
                type="button"
                aria-label="Fewer words"
                disabled={clampedCount <= minWords}
                onClick={() => persistWordCount(clampedCount - 1)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-200 text-lg font-medium disabled:opacity-40"
              >
                −
              </button>
              <span className="min-w-[3ch] text-center text-2xl font-bold tabular-nums text-ink">
                {clampedCount}
              </span>
              <button
                type="button"
                aria-label="More words"
                disabled={clampedCount >= maxWords}
                onClick={() => persistWordCount(clampedCount + 1)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-200 text-lg font-medium disabled:opacity-40"
              >
                +
              </button>
            </div>
          </section>
        ) : null}

        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">
          Situations
        </h2>

        <button
          type="button"
          onClick={onToggleAll}
          className={`mb-3 flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${
            selectAll
              ? 'border-coral bg-coral/10'
              : 'border-border-200 bg-surface'
          }`}
        >
          <span className="text-xl" aria-hidden>
            🌐
          </span>
          <span className="flex-1 font-semibold text-ink">All situations</span>
          <span
            className={`h-5 w-5 rounded-full border-2 ${
              selectAll ? 'border-coral bg-coral' : 'border-border-300'
            }`}
            aria-hidden
          />
        </button>

        <ul className="space-y-2">
          {allSituations.map((sit) => {
            const checked = !selectAll && selected.has(sit.id)
            return (
              <li key={sit.id}>
                <button
                  type="button"
                  disabled={selectAll}
                  onClick={() => toggleSituation(sit.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                    checked
                      ? 'border-coral bg-coral/10'
                      : 'border-border-200 bg-surface'
                  } ${selectAll ? 'opacity-50' : ''}`}
                >
                  <span className="text-2xl" aria-hidden>
                    {sit.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink">{sit.chinese}</span>
                    <span className="block text-xs text-ink-muted">{sit.label}</span>
                  </span>
                  <span
                    className={`h-5 w-5 shrink-0 rounded border-2 ${
                      checked ? 'border-coral bg-coral' : 'border-border-300'
                    }`}
                    aria-hidden
                  />
                </button>
              </li>
            )
          })}
        </ul>

        <Link
          to={playUrl}
          aria-disabled={!canStart}
          onClick={(e) => {
            if (!canStart) e.preventDefault()
          }}
          className={`mt-6 block w-full rounded-xl py-3.5 text-center text-sm font-semibold text-white ${
            canStart ? 'bg-coral' : 'pointer-events-none bg-border'
          }`}
        >
          Start
        </Link>
      </main>
      <BottomNav />
    </div>
  )
}
