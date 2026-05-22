import { useEffect, useMemo, useRef, useState } from 'react'
import SpeakButton from './SpeakButton.jsx'
import VocabCardExpanded from './VocabCardExpanded.jsx'
import CameraIcon from './CameraIcon.jsx'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import { useDB } from '../hooks/useDB.js'
import { processImageFile } from '../lib/photoBlob.js'

export default function VocabCard({
  item,
  starred,
  onToggleStar,
  onUserWordsChanged,
  showImageSection = true,
  manualReorder = false,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
}) {
  const db = useDB()
  const [expanded, setExpanded] = useState(false)
  const [reveal, cycleReveal] = useRevealLevel()
  const [photoUrl, setPhotoUrl] = useState('')
  const [builtinOk, setBuiltinOk] = useState(false)
  const inputRef = useRef(null)
  const fallback = useMemo(() => (item.image ? `/images/vocab/${item.image}` : ''), [item.image])
  const hasImage = Boolean(photoUrl || builtinOk)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    async function loadPhoto() {
      const row = await db.getPhoto(`photo-${item.id}`)
      if (!active || !row?.blob) return
      objectUrl = URL.createObjectURL(row.blob)
      setPhotoUrl(objectUrl)
    }
    loadPhoto()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [db, item.id])

  useEffect(() => {
    if (!fallback) {
      setBuiltinOk(false)
      return undefined
    }
    let active = true
    const probe = new Image()
    probe.onload = () => {
      if (active) setBuiltinOk(true)
    }
    probe.onerror = () => {
      if (active) setBuiltinOk(false)
    }
    probe.src = fallback
    return () => {
      active = false
    }
  }, [fallback])

  async function onPickPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const safeBlob = await processImageFile(file)
    await db.savePhoto(item.id, safeBlob, safeBlob.type)
    if (item.mine) {
      await db.updateUserWord(item.id, { photoId: `photo-${item.id}` })
    }
    setPhotoUrl(URL.createObjectURL(safeBlob))
  }

  async function onRemovePhoto() {
    if (!photoUrl) return
    if (!window.confirm('Remove your photo?')) return
    await db.deletePhoto(`photo-${item.id}`)
    if (item.mine) await db.updateUserWord(item.id, { photoId: null })
    setPhotoUrl('')
  }

  return (
    <>
      <div
        className={`card flex flex-col text-left ${
          manualReorder ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        draggable={manualReorder}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        {showImageSection ? (
          <div className="relative h-20 bg-muted">
            {hasImage ? (
              <img
                src={photoUrl || fallback}
                alt=""
                className="h-full w-full object-cover"
                onError={() => {
                  if (!photoUrl) setBuiltinOk(false)
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex h-full w-full items-center justify-center text-ink-faint transition-colors hover:bg-surface-hover hover:text-coral"
                aria-label={`Add photo for ${item.chinese}`}
              >
                <CameraIcon className="h-7 w-7" />
              </button>
            )}
            {hasImage ? (
              <div className="absolute right-1 top-1 flex gap-1">
                <button
                  type="button"
                  className="rounded bg-surface/90 p-1 text-ink-muted shadow-sm"
                  onClick={() => inputRef.current?.click()}
                  aria-label="Change photo"
                >
                  <CameraIcon className="h-4 w-4" />
                </button>
                {photoUrl ? (
                  <button
                    type="button"
                    onClick={onRemovePhoto}
                    className="rounded bg-surface/90 px-1.5 py-0.5 text-xs shadow-sm"
                    aria-label="Remove photo"
                  >
                    🗑
                  </button>
                ) : null}
              </div>
            ) : null}
            {item.mine ? (
              <span className="absolute left-1 top-1 rounded-full bg-coral px-1.5 py-0.5 text-[10px] text-white">
                mine
              </span>
            ) : null}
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
        <div className="flex gap-1.5 p-2">
          {manualReorder ? (
            <div className="flex shrink-0 flex-col justify-center gap-0.5">
              <button
                type="button"
                onClick={onMoveUp}
                className="rounded border border-border bg-surface px-1 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"
                aria-label="Move earlier"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                className="rounded border border-border bg-surface px-1 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"
                aria-label="Move later"
              >
                ↓
              </button>
            </div>
          ) : null}
          <button
            type="button"
            onClick={cycleReveal}
            className="min-w-0 flex-1 rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-surface-hover"
            aria-label={
              reveal === 0
                ? 'Show pinyin'
                : reveal === 1
                  ? 'Show English'
                  : 'Hide pinyin and English'
            }
          >
            <p className="font-chinese text-base font-bold leading-tight text-ink">{item.chinese}</p>
            {reveal >= 1 ? (
              <p className="pinyin-text mt-0.5 text-xs leading-snug">{item.pinyin}</p>
            ) : null}
            {reveal >= 2 ? (
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{item.english}</p>
            ) : null}
          </button>
          <div
            className="flex shrink-0 flex-col gap-1"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <SpeakButton text={item.chinese} label={`Speak ${item.chinese}`} />
            <button
              type="button"
              aria-label={starred ? 'Remove favourite' : 'Add favourite'}
              aria-pressed={starred}
              onClick={() => onToggleStar?.()}
              className={`rounded-lg border border-border bg-surface p-2 transition-colors duration-100 hover:bg-surface-hover ${
                starred ? 'text-amber-500' : 'text-ink-faint'
              }`}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="currentColor"
                  d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                />
              </svg>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="border-t border-border px-2 py-1.5 text-center text-[11px] font-medium text-coral hover:bg-surface-hover"
        >
          Example
        </button>
      </div>

      {expanded ? (
        <VocabCardExpanded
          key={`${item.id}-${item.note ?? ''}`}
          item={item}
          starred={starred}
          onToggleStar={onToggleStar}
          onClose={() => setExpanded(false)}
          onNoteSaved={onUserWordsChanged}
        />
      ) : null}
    </>
  )
}
