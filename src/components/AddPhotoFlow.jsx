import { useEffect, useMemo, useRef, useState } from 'react'
import SpeakButton from './SpeakButton.jsx'
import SituationPicker from './SituationPicker.jsx'
import TagPicker from './TagPicker.jsx'
import { useDB } from '../hooks/useDB.js'
import { useSettings } from '../hooks/useSettings.js'
import { enrichUserInput } from '../lib/gemini.js'
import { processImageFile } from '../lib/photoBlob.js'
import { saveWordWithProgress } from '../lib/userContent.js'

export default function AddPhotoFlow({ open, onClose, defaultSituationId }) {
  const db = useDB()
  const { settings } = useSettings()
  const cameraInputRef = useRef(null)
  const libraryInputRef = useRef(null)
  const [step, setStep] = useState('pick')
  const [previewUrl, setPreviewUrl] = useState('')
  const [photoBlob, setPhotoBlob] = useState(null)
  const [label, setLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [type, setType] = useState('word')
  const [situationIds, setSituationIds] = useState(
    defaultSituationId ? [defaultSituationId] : ['general'],
  )
  const [tags, setTags] = useState([])
  const [note, setNote] = useState('')
  const [toast, setToast] = useState('')

  const primarySituationId = useMemo(
    () => situationIds[0] || 'general',
    [situationIds],
  )

  useEffect(() => {
    if (!open) return undefined
    setStep('pick')
    setPreviewUrl('')
    setPhotoBlob(null)
    setLabel('')
    setResult(null)
    setType('word')
    setSituationIds(defaultSituationId ? [defaultSituationId] : ['general'])
    setTags([])
    setNote('')
    setToast('')
    return undefined
  }, [open, defaultSituationId])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  async function onFileChosen(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const blob = await processImageFile(file)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPhotoBlob(blob)
      setPreviewUrl(URL.createObjectURL(blob))
      setStep('label')
    } catch (err) {
      console.error(err)
      setToast('Could not read that image. Try another.')
    }
  }

  async function onEnrich() {
    if (!label.trim()) return
    setLoading(true)
    setToast('')
    try {
      const data = await enrichUserInput(label.trim(), settings)
      setResult(data)
      setType(data.detectedType || 'word')
      setTags(Array.isArray(data.suggestedTags) ? data.suggestedTags : [])
      setStep('review')
    } catch (err) {
      console.error(err)
      setToast(err?.message || 'Could not enrich. Check your API key and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function onSave() {
    if (!result?.chinese || !photoBlob) return
    setLoading(true)
    try {
      const payload = {
        chinese: result.chinese,
        pinyin: result.pinyin,
        english: result.english,
        tags,
        note: note || '',
        source: 'photo',
        primarySituationId,
        situationIds,
        type: type === 'word' ? result.wordType || 'other' : 'phrase',
        hskEstimate: type === 'word' ? result.hskEstimate || null : null,
        example: type === 'word' ? result.example || null : null,
      }

      if (type === 'word') {
        const id = await saveWordWithProgress(db, payload)
        if (id) {
          await db.savePhoto(id, photoBlob, photoBlob.type)
          await db.updateUserWord(id, { photoId: `photo-${id}` })
        }
      } else {
        await db.saveUserPhrase(payload)
      }

      setToast('Saved to your library')
      window.setTimeout(() => onClose?.(), 1400)
    } catch (err) {
      console.error(err)
      setToast(err?.message || 'Save failed.')
    } finally {
      setLoading(false)
    }
  }

  function backFromLabel() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl('')
    setPhotoBlob(null)
    setLabel('')
    setStep('pick')
  }

  function backFromReview() {
    setResult(null)
    setStep('label')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[75] bg-black/35" onClick={onClose}>
      <div
        className="fixed bottom-0 left-0 right-0 mx-auto flex max-h-[96dvh] w-full max-w-lg flex-col rounded-t-2xl bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-border" />
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            {step !== 'pick' ? (
              <button
                type="button"
                onClick={step === 'label' ? backFromLabel : backFromReview}
                className="text-sm font-medium text-coral"
              >
                ← Back
              </button>
            ) : (
              <h2 className="font-semibold">Add photo</h2>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xl text-ink-muted"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-28">
          {step === 'pick' ? (
            <>
              <p className="text-sm text-ink-muted">
                Take a photo or choose one from your library. You will label what it is, and the app will build the vocab entry.
              </p>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-coral bg-coral/5 py-4 text-sm font-semibold text-coral"
              >
                <span className="text-xl" aria-hidden>
                  📷
                </span>
                Take photo
              </button>
              <button
                type="button"
                onClick={() => libraryInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface py-4 text-sm font-semibold text-ink"
              >
                <span className="text-xl" aria-hidden>
                  🖼
                </span>
                Choose from library
              </button>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={onFileChosen}
              />
              <input
                ref={libraryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChosen}
              />
            </>
          ) : null}

          {step === 'label' ? (
            <>
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Your photo"
                  className="mx-auto max-h-48 w-full rounded-xl object-cover"
                />
              ) : null}
              <div>
                <label
                  htmlFor="photo-label"
                  className="text-sm font-semibold text-ink"
                >
                  What is this?
                </label>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Type in Chinese or English — same as adding from chat.
                </p>
                <textarea
                  id="photo-label"
                  className="mt-2 min-h-24 w-full rounded-xl border border-border p-3 text-[15px] outline-none focus:border-coral"
                  placeholder="e.g. tired, 累, or 我想睡觉"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  autoFocus
                />
              </div>
              <button
                type="button"
                onClick={onEnrich}
                disabled={loading || !label.trim()}
                className="w-full rounded-xl bg-coral py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Creating vocab…' : 'Continue'}
              </button>
            </>
          ) : null}

          {step === 'review' && result ? (
            <div className="space-y-3 rounded-xl border border-border p-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt=""
                  className="h-28 w-full rounded-lg object-cover"
                />
              ) : null}
              <input
                className="w-full text-2xl font-bold outline-none"
                value={result.chinese || ''}
                onChange={(e) =>
                  setResult((r) => ({ ...r, chinese: e.target.value }))
                }
              />
              <input
                className="w-full text-coral outline-none"
                value={result.pinyin || ''}
                onChange={(e) =>
                  setResult((r) => ({ ...r, pinyin: e.target.value }))
                }
              />
              <input
                className="w-full text-sm text-ink-muted outline-none"
                value={result.english || ''}
                onChange={(e) =>
                  setResult((r) => ({ ...r, english: e.target.value }))
                }
              />
              <div className="flex items-center gap-2">
                <SpeakButton text={result.chinese || ''} label="Speak Chinese" />
                {type === 'word' && result.hskEstimate ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    HSK {result.hskEstimate}
                  </span>
                ) : null}
                {type === 'word' && result.wordType ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {result.wordType}
                  </span>
                ) : null}
              </div>
              {type === 'word' && result.example ? (
                <div className="rounded-lg bg-muted p-2 text-sm">
                  <input
                    className="mb-1 w-full bg-transparent font-medium outline-none"
                    value={result.example.chinese || ''}
                    onChange={(e) =>
                      setResult((r) => ({
                        ...r,
                        example: { ...r.example, chinese: e.target.value },
                      }))
                    }
                  />
                  <input
                    className="mb-1 w-full bg-transparent text-coral outline-none"
                    value={result.example.pinyin || ''}
                    onChange={(e) =>
                      setResult((r) => ({
                        ...r,
                        example: { ...r.example, pinyin: e.target.value },
                      }))
                    }
                  />
                  <input
                    className="w-full bg-transparent text-ink-muted outline-none"
                    value={result.example.english || ''}
                    onChange={(e) =>
                      setResult((r) => ({
                        ...r,
                        example: { ...r.example, english: e.target.value },
                      }))
                    }
                  />
                </div>
              ) : null}
              <div className="flex gap-2">
                {['word', 'phrase'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setType(opt)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      type === opt
                        ? 'border-coral text-coral'
                        : 'border-border text-ink-muted'
                    }`}
                  >
                    {opt[0].toUpperCase() + opt.slice(1)}
                  </button>
                ))}
              </div>
              <SituationPicker multiple value={situationIds} onChange={setSituationIds} />
              <TagPicker value={tags} onChange={setTags} />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-coral"
              />
              <button
                type="button"
                onClick={onSave}
                disabled={loading || !result.chinese}
                className="w-full rounded-xl bg-coral py-2.5 font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Saving…' : 'Save with photo'}
              </button>
            </div>
          ) : null}
        </div>

        {toast ? (
          <div className="toast-snackbar pointer-events-none absolute bottom-20 left-1/2 z-10 max-w-[90%] -translate-x-1/2 text-center">
            {toast}
          </div>
        ) : null}
      </div>
    </div>
  )
}
