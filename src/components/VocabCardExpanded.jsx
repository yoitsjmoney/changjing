import SpeakButton from './SpeakButton.jsx'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import SituationPicker from './SituationPicker.jsx'
import { useState } from 'react'
import { useDB } from '../hooks/useDB.js'
import { saveWordWithProgress } from '../lib/userContent.js'

export default function VocabCardExpanded({
  item,
  starred,
  onToggleStar,
  onClose,
  onNoteSaved,
}) {
  const db = useDB()
  const ex = item.example
  const [reveal, cycleReveal] = useRevealLevel()
  const [exReveal, cycleExReveal] = useRevealLevel()
  const [note, setNote] = useState(item.note || '')
  const [moveTo, setMoveTo] = useState(['general'])

  async function moveCopy() {
    await saveWordWithProgress(db, {
      ...item,
      id: undefined,
      source: item.source || 'manual',
      note,
      primarySituationId: moveTo[0] || 'general',
      situationIds: moveTo,
    })
  }

  async function saveNote() {
    const all = await db.getUserWords()
    const row = all.find((w) => w.wordId === item.id || w.id === item.id)
    if (row) {
      await db.updateUserWord(row.id, { note })
      onNoteSaved?.()
      return
    }
    await saveWordWithProgress(db, {
      chinese: item.chinese,
      pinyin: item.pinyin,
      english: item.english,
      type: item.type,
      hskEstimate: item.hsk ?? item.hskEstimate,
      example: item.example,
      image: item.image,
      emoji: item.emoji,
      wordId: item.id,
      note,
      source: 'manual',
      primarySituationId: moveTo[0] || 'general',
      situationIds: moveTo,
    })
    onNoteSaved?.()
  }

  return (
    <div
      className="modal-backdrop z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-expanded-title"
      onClick={onClose}
    >
      <div
        className="modal-sheet max-h-[90dvh] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-surface px-4 py-3">
          <h2 id="vocab-expanded-title" className="text-sm font-semibold">
            Example
          </h2>
          <button
            type="button"
            className="rounded-lg px-3 py-1 text-sm text-ink-muted hover:bg-muted"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <SpeakButton
              text={item.chinese}
              label="Speak word"
              className="px-3"
            />
            <button
              type="button"
              aria-label={starred ? 'Remove favourite' : 'Add favourite'}
              aria-pressed={starred}
              onClick={onToggleStar}
              className={`rounded-lg border border-border px-3 py-2 text-sm ${
                starred ? 'text-amber-500' : 'text-ink-muted'
              }`}
            >
              {starred ? 'Starred' : 'Star'}
            </button>
          </div>

          <button
            type="button"
            onClick={cycleReveal}
            className="mt-4 w-full rounded-xl border border-border bg-muted/80 px-3 py-3 text-left hover:bg-muted"
            aria-label={
              reveal === 0
                ? 'Show pinyin'
                : reveal === 1
                  ? 'Show English'
                  : 'Hide pinyin and English'
            }
          >
            <p className="text-2xl font-bold text-ink">{item.chinese}</p>
            {reveal >= 1 ? (
              <p className="mt-1 text-coral">{item.pinyin}</p>
            ) : null}
            {reveal >= 2 ? (
              <p className="text-sm text-ink-muted">{item.english}</p>
            ) : null}
          </button>

          {ex ? (
            <div className="mt-6 rounded-xl border border-border bg-muted p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-subtle">
                Example sentence
              </p>
              <button
                type="button"
                onClick={cycleExReveal}
                className="mt-2 w-full text-left"
                aria-label={
                  exReveal === 0
                    ? 'Show pinyin'
                    : exReveal === 1
                      ? 'Show English'
                      : 'Hide pinyin and English'
                }
              >
                <p className="text-lg font-semibold leading-snug">{ex.chinese}</p>
                {exReveal >= 1 ? (
                  <p className="mt-1 text-coral">{ex.pinyin}</p>
                ) : null}
                {exReveal >= 2 ? (
                  <p className="mt-1 text-sm text-ink-muted">{ex.english}</p>
                ) : null}
              </button>
              <div className="mt-3">
                <SpeakButton text={ex.chinese} label="Speak example" />
              </div>
            </div>
          ) : null}
          <div className="mt-4 rounded-xl border border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-subtle">Move / copy to situation</p>
            <SituationPicker multiple value={moveTo} onChange={setMoveTo} />
            <button type="button" className="mt-2 rounded-lg border border-border px-3 py-1 text-sm" onClick={moveCopy}>
              Save copy
            </button>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-subtle">Add note</p>
            <input
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Your note"
            />
            <button type="button" className="mt-2 rounded-lg bg-coral px-3 py-1.5 text-sm font-semibold text-white" onClick={saveNote}>
              Save note
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
