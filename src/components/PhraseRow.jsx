import { Link } from 'react-router-dom'
import SpeakButton from './SpeakButton.jsx'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import { useState } from 'react'
import TagPicker from './TagPicker.jsx'
import SituationPicker from './SituationPicker.jsx'
import { useDB } from '../hooks/useDB.js'

export default function PhraseRow({
  phrase,
  situationId,
  starred,
  onToggleStar,
  manualReorder = false,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
}) {
  const db = useDB()
  const [reveal, cycleReveal] = useRevealLevel()
  const [editOpen, setEditOpen] = useState(false)
  const [tags, setTags] = useState(phrase.tags || [])
  const [note, setNote] = useState(phrase.note || '')
  const [situationIds, setSituationIds] = useState(
    phrase.situationIds || [phrase.primarySituationId || situationId || 'general'],
  )

  async function saveAnnotation() {
    await db.saveUserPhrase({
      ...phrase,
      id: phrase.mine ? phrase.id : undefined,
      source: phrase.source || 'manual',
      tags,
      note,
      situationIds,
      primarySituationId: situationIds[0] || 'general',
    })
    setEditOpen(false)
  }

  return (
    <div
      className={`card flex gap-3 px-3 py-2.5 ${
        manualReorder ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
      draggable={manualReorder}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {manualReorder ? (
        <div className="flex shrink-0 flex-col justify-center gap-0.5">
          <button
            type="button"
            onClick={onMoveUp}
            className="rounded border border-border bg-surface px-1 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"
            aria-label="Move up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            className="rounded border border-border bg-surface px-1 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"
            aria-label="Move down"
          >
            ↓
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={cycleReveal}
        className="min-w-0 flex-1 rounded-lg px-1 py-0.5 text-left hover:bg-surface-hover"
        aria-label={
          reveal === 0
            ? 'Show pinyin'
            : reveal === 1
              ? 'Show English'
              : 'Hide pinyin and English'
        }
      >
        <p className="font-chinese text-[17px] font-semibold leading-snug text-ink">
          {phrase.chinese}
        </p>
        {reveal >= 1 ? (
          <p className="pinyin-text mt-1 text-sm">{phrase.pinyin}</p>
        ) : null}
        {reveal >= 2 ? (
          <p className="mt-1 text-sm text-ink-muted">{phrase.english}</p>
        ) : null}
      </button>
      <div
        className="flex shrink-0 flex-col items-end gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex gap-1">
          <SpeakButton text={phrase.chinese} label="Speak phrase" />
          <Link
            to={`/chat/${situationId}`}
            state={{ prefilledChinese: phrase.chinese }}
            className="inline-flex items-center justify-center rounded-lg border border-border bg-surface p-2 text-ink-muted transition-colors hover:bg-surface-hover"
            aria-label="Ask tutor about this phrase"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M21 15a4 4 0 0 1-4 4H8l-5 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
            </svg>
          </Link>
        </div>
        <button
          type="button"
          aria-label={starred ? 'Remove favourite' : 'Add favourite'}
          aria-pressed={starred}
          onClick={onToggleStar}
          className={`rounded-lg p-1.5 ${starred ? 'text-amber-500' : 'text-ink-faint hover:text-ink-faint'}`}
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden>
            <path
              fill="currentColor"
              d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setEditOpen((v) => !v)}
          className="rounded-lg border border-border bg-surface p-1.5 text-ink-faint"
          aria-label="Edit phrase annotation"
        >
          ✎
        </button>
      </div>
      {phrase.mine ? <span className="self-start rounded-full bg-coral/10 px-2 py-0.5 text-[10px] text-coral">mine</span> : null}
      {editOpen ? (
        <div className="mt-2 w-full rounded-lg border border-border bg-muted p-2">
          <TagPicker value={tags} onChange={setTags} />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="mt-2 w-full rounded border border-border px-2 py-1 text-xs outline-none" />
          <SituationPicker multiple value={situationIds} onChange={setSituationIds} />
          <button type="button" onClick={saveAnnotation} className="mt-2 rounded bg-coral px-3 py-1 text-xs font-semibold text-white">Save</button>
        </div>
      ) : null}
    </div>
  )
}
